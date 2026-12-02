use std::fs;
use std::path::{Path, PathBuf};

/// Resolves all storage paths strictly inside the application's own folder
/// so DisQuest remains 100% portable and writes nothing to %APPDATA% or %LOCALAPPDATA%.
#[derive(Debug, Clone)]
pub struct PortablePaths {
    pub webview_dir: PathBuf,
    pub cache_dir: PathBuf,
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
        let cache_dir = data_dir.join("cache");
        let games_dir = data_dir.join("games");

        let _ = fs::create_dir_all(&webview_dir);
        let _ = fs::create_dir_all(&cache_dir);
        let _ = fs::create_dir_all(&games_dir);

        Self {
            webview_dir,
            cache_dir,
            games_dir,
        }
    }

    pub fn catalog_cache_file(&self) -> PathBuf {
        self.cache_dir.join("detectable.json")
    }

    pub fn base_runner_file(&self) -> PathBuf {
        self.cache_dir.join("runner-win.exe")
    }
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
