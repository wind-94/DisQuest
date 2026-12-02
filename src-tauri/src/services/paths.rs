use std::fs;
use std::path::{Path, PathBuf};

/// Resolves all storage paths strictly inside the application's own folder
/// so DisQuest remains 100% portable and writes nothing to %APPDATA% or %LOCALAPPDATA%.
#[derive(Debug, Clone)]
pub struct PortablePaths {
    pub data_dir: PathBuf,
    pub webview_dir: PathBuf,
    pub games_dir: PathBuf,
}

impl PortablePaths {
    pub fn resolve() -> Self {
        let root = resolve_portable_root();
        let data_dir = if cfg!(debug_assertions) {
            root.join("portable_data")
        } else {
            root.join("data")
        };

        let webview_dir = data_dir.join("webview");
        let games_dir = data_dir.join("games");

        let _ = fs::create_dir_all(&data_dir);
        let _ = fs::create_dir_all(&webview_dir);
        let _ = fs::create_dir_all(&games_dir);

        migrate_legacy_cache_layout(&data_dir);

        Self {
            data_dir,
            webview_dir,
            games_dir,
        }
    }

    pub fn catalog_cache_file(&self) -> PathBuf {
        self.data_dir.join("catalog.json")
    }

    pub fn base_runner_file(&self) -> PathBuf {
        self.data_dir.join("runner.exe")
    }
}

fn migrate_legacy_cache_layout(data_dir: &Path) {
    let legacy_dir = data_dir.join("cache");
    if !legacy_dir.exists() {
        return;
    }

    let legacy_catalog = legacy_dir.join("detectable.json");
    let new_catalog = data_dir.join("catalog.json");
    if legacy_catalog.exists() {
        if !new_catalog.exists() {
            let _ = fs::rename(&legacy_catalog, &new_catalog);
        } else {
            let _ = fs::remove_file(&legacy_catalog);
        }
    }

    let legacy_runner = legacy_dir.join("runner-win.exe");
    if legacy_runner.exists() {
        let _ = fs::remove_file(&legacy_runner);
    }

    let _ = fs::remove_dir(&legacy_dir);
}

fn resolve_portable_root() -> PathBuf {
    if cfg!(debug_assertions) {
        let manifest_dir = Path::new(env!("CARGO_MANIFEST_DIR"));
        if let Some(workspace_root) = manifest_dir.parent() {
            return workspace_root.to_path_buf();
        }
    }

    std::env::current_exe()
        .ok()
        .and_then(|exe| exe.parent().map(Path::to_path_buf))
        .unwrap_or_else(|| PathBuf::from("."))
}
