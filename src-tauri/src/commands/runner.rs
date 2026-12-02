use std::sync::Arc;
use tauri::State;

use crate::models::session::RunningProcessInfo;
use crate::services::runner::RunnerService;

pub struct RunnerState(pub Arc<RunnerService>);

#[tauri::command]
pub async fn start_game_runner(
    state: State<'_, RunnerState>,
    game_id: String,
    exe_name: String,
    enable_rpc: Option<bool>,
) -> Result<RunningProcessInfo, String> {
    let service = Arc::clone(&state.0);
    let rpc_enabled = enable_rpc.unwrap_or(false);
    tokio::task::spawn_blocking(move || service.start_game(&game_id, &exe_name, rpc_enabled))
        .await
        .map_err(|err| format!("Runner task failed: {err}"))?
}

#[tauri::command]
pub async fn stop_game_runner(
    state: State<'_, RunnerState>,
    game_id: String,
    clean_files: Option<bool>,
) -> Result<(), String> {
    let service = Arc::clone(&state.0);
    let clean = clean_files.unwrap_or(true);
    tokio::task::spawn_blocking(move || service.stop_game(&game_id, clean))
        .await
        .map_err(|err| format!("Stop task failed: {err}"))?
}

#[tauri::command]
pub async fn stop_all_runners(
    state: State<'_, RunnerState>,
    clean_files: Option<bool>,
) -> Result<(), String> {
    let service = Arc::clone(&state.0);
    let clean = clean_files.unwrap_or(true);
    tokio::task::spawn_blocking(move || service.stop_all(clean))
        .await
        .map_err(|err| format!("Stop all task failed: {err}"))?
}

#[tauri::command]
pub async fn list_active_runners(state: State<'_, RunnerState>) -> Result<Vec<RunningProcessInfo>, String> {
    let service = Arc::clone(&state.0);
    tokio::task::spawn_blocking(move || service.list_active())
        .await
        .map_err(|err| format!("List runners task failed: {err}"))
}
