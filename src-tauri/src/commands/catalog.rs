use std::sync::Arc;
use tauri::State;

use crate::models::game::{CatalogStatus, DetectableGame};
use crate::services::catalog::CatalogService;

pub struct CatalogState(pub Arc<CatalogService>);

#[tauri::command]
pub async fn get_catalog_status(state: State<'_, CatalogState>) -> Result<CatalogStatus, String> {
    let service = Arc::clone(&state.0);
    tokio::task::spawn_blocking(move || service.status())
        .await
        .map_err(|err| format!("Catalog status task failed: {err}"))
}

#[tauri::command]
pub async fn search_catalog(
    state: State<'_, CatalogState>,
    query: String,
    limit: Option<usize>,
) -> Result<Vec<DetectableGame>, String> {
    let service = Arc::clone(&state.0);
    let cap = limit.unwrap_or(25);
    tokio::task::spawn_blocking(move || service.search(&query, cap))
        .await
        .map_err(|err| format!("Catalog search failed: {err}"))
}

#[tauri::command]
pub async fn refresh_catalog(state: State<'_, CatalogState>) -> Result<CatalogStatus, String> {
    state.0.refresh_from_discord().await
}

#[tauri::command]
pub async fn clear_catalog_cache(state: State<'_, CatalogState>) -> Result<CatalogStatus, String> {
    let service = Arc::clone(&state.0);
    tokio::task::spawn_blocking(move || service.clear_cache())
        .await
        .map_err(|err| format!("Clear cache task failed: {err}"))?
}
