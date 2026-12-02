export interface GameExecutable {
  os: 'win32' | 'osx' | 'linux';
  name: string;
  isLauncher: boolean;
}

export interface DetectableGame {
  id: string;
  name: string;
  iconHash?: string;
  aliases?: string[];
  executables: GameExecutable[];
  verified: boolean;
}
