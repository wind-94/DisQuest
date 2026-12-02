use crate::models::session::DiscordStatus;
use crate::services::discord;

#[tauri::command]
pub async fn check_discord_status() -> Result<DiscordStatus, String> {
    tokio::task::spawn_blocking(discord::check_discord_running)
        .await
        .map_err(|err| format!("Discord check failed: {err}"))
}
