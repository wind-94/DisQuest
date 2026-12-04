use std::collections::HashSet;
use std::fs;
use std::path::PathBuf;
use std::sync::{Arc, Condvar, Mutex, RwLock};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::Deserialize;

use crate::models::game::{CatalogStatus, DetectableGame, GameExecutable};

const DISCORD_DETECTABLE_URL: &str = "https://discord.com/api/v10/applications/detectable";
const DISCORD_NON_GAMES_URL: &str =
    "https://discord.com/api/v10/applications/non-games/detectable";
const CACHE_MAX_AGE: Duration = Duration::from_secs(12 * 60 * 60);

#[derive(Debug, Deserialize)]
struct RawDetectableApp {
    id: String,
    name: String,
    #[serde(default, alias = "icon_hash")]
    icon: Option<String>,
    #[serde(default)]
    aliases: Vec<String>,
    #[serde(default)]
    executables: Vec<RawExecutable>,
}

#[derive(Debug, Deserialize)]
struct RawExecutable {
    os: String,
    name: String,
    #[serde(default)]
    is_launcher: bool,
}

struct IndexedGame {
    game: DetectableGame,
    name_lower: String,
    search_blob: String,
}

pub struct CatalogService {
    cache_file: PathBuf,
    entries: RwLock<Vec<IndexedGame>>,
    initial_ready: (Mutex<bool>, Condvar),
    http: reqwest::Client,
}

impl CatalogService {
    pub fn new(cache_file: PathBuf) -> Arc<Self> {
        let http = reqwest::Client::builder()
            .user_agent("DisQuest/1.0")
            .timeout(Duration::from_secs(20))
            .build()
            .unwrap_or_else(|_| reqwest::Client::new());

        let service = Arc::new(Self {
            cache_file,
            entries: RwLock::new(Vec::new()),
            initial_ready: (Mutex::new(false), Condvar::new()),
            http,
        });

        let bg = Arc::clone(&service);
        std::thread::spawn(move || {
            let initial = load_cache_from_disk(&bg.cache_file);
            let indexed = build_index(initial);
            if let Ok(mut guard) = bg.entries.write() {
                *guard = indexed;
            }
            let (lock, cvar) = &bg.initial_ready;
            if let Ok(mut ready) = lock.lock() {
                *ready = true;
                cvar.notify_all();
            }
        });

        service
    }

    fn wait_until_loaded(&self) {
        let (lock, cvar) = &self.initial_ready;
        if let Ok(mut ready) = lock.lock() {
            while !*ready {
                ready = match cvar.wait(ready) {
                    Ok(guard) => guard,
                    Err(poisoned) => poisoned.into_inner(),
                };
            }
        }
    }

    pub fn status(&self) -> CatalogStatus {
        self.wait_until_loaded();
        let count = self.entries.read().map(|guard| guard.len()).unwrap_or(0);
        let has_cache = self.cache_file.exists();
        let last_updated_ms = cache_modified_ms(&self.cache_file);
        let is_stale = count == 0
            || last_updated_ms
                .map(|ms| is_timestamp_older_than(ms, CACHE_MAX_AGE))
                .unwrap_or(true);
        CatalogStatus {
            total_games: count,
            cache_path: self.cache_file.to_string_lossy().into_owned(),
            has_cache,
            is_stale,
            last_updated_ms,
        }
    }

    pub fn search(&self, query: &str, limit: usize) -> Vec<DetectableGame> {
        self.wait_until_loaded();
        let trimmed = query.trim().to_ascii_lowercase();
        if trimmed.is_empty() {
            return Vec::new();
        }

        let max_results = limit.clamp(1, 50);
        let Ok(guard) = self.entries.read() else {
            return Vec::new();
        };

        let mut exact = Vec::new();
        let mut prefix = Vec::new();
        let mut contains = Vec::new();

        for item in guard.iter() {
            if item.name_lower == trimmed {
                exact.push(item.game.clone());
                if exact.len() >= max_results {
                    break;
                }
            } else if item.name_lower.starts_with(&trimmed) {
                if exact.len() + prefix.len() < max_results {
                    prefix.push(item.game.clone());
                }
            } else if exact.len() + prefix.len() + contains.len() < max_results
                && item.search_blob.contains(&trimmed)
            {
                contains.push(item.game.clone());
            }
        }

        exact.extend(prefix);
        exact.extend(contains);
        exact.truncate(max_results);
        exact
    }

    pub async fn refresh_from_discord(&self) -> Result<CatalogStatus, String> {
        let http_games = self.http.clone();
        let http_non_games = self.http.clone();
        let games_task = tauri::async_runtime::spawn(async move {
            fetch_raw_list(&http_games, DISCORD_DETECTABLE_URL).await
        });
        let non_games_task = tauri::async_runtime::spawn(async move {
            fetch_raw_list(&http_non_games, DISCORD_NON_GAMES_URL).await
        });

        let mut combined = games_task
            .await
            .map_err(|err| format!("Catalog fetch task failed: {err}"))??;
        if let Ok(Ok(non_games)) = non_games_task.await {
            combined.extend(non_games);
        }

        let slim_games = filter_windows_games(combined);
        save_cache_to_disk(&self.cache_file, &slim_games)?;

        let indexed = build_index(slim_games);
        if let Ok(mut guard) = self.entries.write() {
            *guard = indexed;
        }

        Ok(self.status())
    }

    pub fn clear_cache(&self) -> Result<CatalogStatus, String> {
        self.wait_until_loaded();
        if self.cache_file.exists() {
            fs::remove_file(&self.cache_file)
                .map_err(|err| format!("Failed to remove cache file: {err}"))?;
        }
        if let Ok(mut guard) = self.entries.write() {
            guard.clear();
        }
        Ok(self.status())
    }
}

async fn fetch_raw_list(
    http: &reqwest::Client,
    url: &str,
) -> Result<Vec<RawDetectableApp>, String> {
    let response = http
        .get(url)
        .send()
        .await
        .map_err(|err| format!("Failed to reach Discord API: {err}"))?;

    if !response.status().is_success() {
        return Err(format!("Discord API returned HTTP {}", response.status()));
    }

    response
        .json::<Vec<RawDetectableApp>>()
        .await
        .map_err(|err| format!("Failed to parse Discord catalog: {err}"))
}

fn filter_windows_games(raw_apps: Vec<RawDetectableApp>) -> Vec<DetectableGame> {
    let mut seen_ids = HashSet::with_capacity(raw_apps.len());
    let mut result = Vec::with_capacity(raw_apps.len() / 2);

    for app in raw_apps {
        if !seen_ids.insert(app.id.clone()) {
            continue;
        }

        let mut win_exes: Vec<GameExecutable> = app
            .executables
            .into_iter()
            .filter(|exe| exe.os == "win32" && !exe.name.trim().is_empty())
            .map(|exe| GameExecutable {
                os: exe.os,
                name: exe.name.replace('\\', "/"),
                is_launcher: exe.is_launcher,
            })
            .collect();

        if win_exes.is_empty() {
            continue;
        }

        // Prioritize non-launcher game executables first
        win_exes.sort_by_key(|exe| exe.is_launcher);

        result.push(DetectableGame {
            id: app.id,
            name: app.name,
            icon_hash: app.icon,
            aliases: app.aliases,
            executables: win_exes,
            verified: true,
        });
    }

    result.sort_by(|a, b| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()));
    result
}

fn build_index(games: Vec<DetectableGame>) -> Vec<IndexedGame> {
    games
        .into_iter()
        .map(|game| {
            let name_lower = game.name.to_ascii_lowercase();
            let mut blob = name_lower.clone();
            for alias in &game.aliases {
                blob.push('\0');
                blob.push_str(&alias.to_ascii_lowercase());
            }
            for exe in &game.executables {
                blob.push('\0');
                blob.push_str(&exe.name.to_ascii_lowercase());
            }
            IndexedGame {
                game,
                name_lower,
                search_blob: blob,
            }
        })
        .collect()
}

fn cache_modified_ms(path: &PathBuf) -> Option<u64> {
    let meta = fs::metadata(path).ok()?;
    let modified = meta.modified().ok()?;
    let elapsed = modified.duration_since(UNIX_EPOCH).ok()?;
    Some(elapsed.as_millis() as u64)
}

fn is_timestamp_older_than(modified_ms: u64, max_age: Duration) -> bool {
    let now_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    now_ms.saturating_sub(modified_ms) >= max_age.as_millis() as u64
}

fn load_cache_from_disk(path: &PathBuf) -> Vec<DetectableGame> {
    let Ok(bytes) = fs::read(path) else {
        return Vec::new();
    };
    serde_json::from_slice(&bytes).unwrap_or_default()
}

fn save_cache_to_disk(path: &PathBuf, games: &[DetectableGame]) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|err| format!("Failed to create cache dir: {err}"))?;
    }

    let tmp_path = path.with_extension("json.tmp");
    let json_bytes = serde_json::to_vec(games)
        .map_err(|err| format!("Failed to serialize catalog cache: {err}"))?;

    fs::write(&tmp_path, json_bytes)
        .map_err(|err| format!("Failed to write cache file: {err}"))?;
    fs::rename(&tmp_path, path)
        .map_err(|err| format!("Failed to finalize cache file: {err}"))?;

    Ok(())
}
