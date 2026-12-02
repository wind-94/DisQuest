import type { NavTab } from '../types/navigation';

class AppState {
  activeTab = $state<NavTab>('home');
  isMaximized = $state(false);
  searchQuery = $state('');
  customExeModalOpen = $state(false);

  setTab(tab: NavTab): void {
    this.activeTab = tab;
  }

  openCustomExeModal(): void {
    this.customExeModalOpen = true;
  }

  closeCustomExeModal(): void {
    this.customExeModalOpen = false;
  }
}

export const appState = new AppState();
