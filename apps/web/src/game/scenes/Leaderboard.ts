import Phaser from 'phaser';
import { AssetKey } from '../config/assetManifest';
import { SCENE_MAIN_MENU } from './MainMenu';
import { gameStore } from '../../store/gameStore';
import { showBackButton, hideBackButton } from '../../telegram';
import {
  fetchGlobalLeaderboard,
  fetchWeeklyLeaderboard,
} from '../../services/api/leaderboardService';
import type { LeaderboardResponse, LeaderboardEntry } from '../../types/api';
import { track } from '../../services/telemetry/telemetryClient';

export const SCENE_LEADERBOARD = 'Leaderboard';

// ---------------------------------------------------------------------------
// Layout constants
// ---------------------------------------------------------------------------

const HEADER_Y = 0.10;
const TAB_Y = 0.16;
const LIST_START_Y = 0.22;
const ROW_HEIGHT = 36;
const ME_BOTTOM_Y = 0.90;

const COLOR_GOLD = '#ffdd57';
const COLOR_SILVER = '#c0c0c0';
const COLOR_BRONZE = '#cd7f32';
const COLOR_DEFAULT = '#e0d7ff';
const COLOR_ME = '#57ff8f';
const COLOR_DIM = '#9b8ecf';
const COLOR_TAB_ACTIVE = '#ffdd57';
const COLOR_TAB_INACTIVE = '#666680';

const RANK_COLORS = [COLOR_GOLD, COLOR_SILVER, COLOR_BRONZE];

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export class Leaderboard extends Phaser.Scene {
  private listContainer!: Phaser.GameObjects.Container;
  private meText!: Phaser.GameObjects.Text;
  private loadingText!: Phaser.GameObjects.Text;
  private tabGlobal!: Phaser.GameObjects.Text;
  private tabWeekly!: Phaser.GameObjects.Text;
  private activeTab: 'global' | 'weekly' = 'global';

  constructor() {
    super({ key: SCENE_LEADERBOARD });
  }

  create(): void {
    const { width, height } = this.scale;
    const cx = width / 2;

    // Background
    this.add
      .image(cx, height / 2, AssetKey.BG_MAIN)
      .setDisplaySize(width, height);

    // Dark overlay for readability
    this.add.rectangle(cx, height / 2, width, height, 0x000000, 0.4);

    // Title
    this.add
      .text(cx, height * HEADER_Y, 'LEADERBOARD', {
        fontFamily: 'monospace',
        fontSize: '28px',
        color: COLOR_DEFAULT,
        stroke: '#6c4bff',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    // Tabs
    this.tabGlobal = this.add
      .text(cx - 70, height * TAB_Y, 'GLOBAL', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: COLOR_TAB_ACTIVE,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.tabWeekly = this.add
      .text(cx + 70, height * TAB_Y, 'WEEKLY', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: COLOR_TAB_INACTIVE,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.tabGlobal.on('pointerdown', () => this.switchTab('global'));
    this.tabWeekly.on('pointerdown', () => this.switchTab('weekly'));

    // Loading indicator
    this.loadingText = this.add
      .text(cx, height * 0.5, 'Loading...', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: COLOR_DIM,
      })
      .setOrigin(0.5);

    // Scrollable list container
    this.listContainer = this.add.container(0, 0);

    // My position (pinned at bottom)
    this.meText = this.add
      .text(cx, height * ME_BOTTOM_Y, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: COLOR_ME,
      })
      .setOrigin(0.5);

    // Back button (text)
    const backBtn = this.add
      .text(cx, height * 0.95, '[ BACK ]', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: COLOR_DIM,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    backBtn.on('pointerover', () => backBtn.setColor(COLOR_DEFAULT));
    backBtn.on('pointerout', () => backBtn.setColor(COLOR_DIM));
    backBtn.on('pointerdown', () => this.goBack());

    // Telegram Back Button
    showBackButton(() => this.goBack());

    // Track & load data
    track('leaderboard_opened');
    this.loadLeaderboard();
  }

  shutdown(): void {
    hideBackButton();
  }

  // ---------------------------------------------------------------------------
  // Tab switching
  // ---------------------------------------------------------------------------

  private switchTab(tab: 'global' | 'weekly'): void {
    if (tab === this.activeTab) {
      return;
    }
    this.activeTab = tab;

    this.tabGlobal.setColor(tab === 'global' ? COLOR_TAB_ACTIVE : COLOR_TAB_INACTIVE);
    this.tabWeekly.setColor(tab === 'weekly' ? COLOR_TAB_ACTIVE : COLOR_TAB_INACTIVE);

    this.loadLeaderboard();
  }

  // ---------------------------------------------------------------------------
  // Data loading
  // ---------------------------------------------------------------------------

  private async loadLeaderboard(): Promise<void> {
    // Clear previous entries
    this.listContainer.removeAll(true);
    this.meText.setText('');
    this.loadingText.setVisible(true);

    try {
      const data = await this.fetchData();
      this.loadingText.setVisible(false);
      this.renderEntries(data.entries);
      this.renderMyPosition(data.me);
    } catch (err) {
      console.warn('[Leaderboard] Failed to load:', err);
      this.loadingText.setText('Failed to load');
    }
  }

  private async fetchData(): Promise<LeaderboardResponse> {
    if (this.activeTab === 'weekly') {
      return fetchWeeklyLeaderboard(20);
    }
    return fetchGlobalLeaderboard(20);
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------

  private renderEntries(entries: LeaderboardEntry[]): void {
    const { width, height } = this.scale;
    const startY = height * LIST_START_Y;
    const currentUserId = gameStore.user?.id ?? '';

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const y = startY + i * ROW_HEIGHT;
      const isMe = entry.playerId === currentUserId;

      const rankColor = entry.rank <= 3
        ? RANK_COLORS[entry.rank - 1]
        : (isMe ? COLOR_ME : COLOR_DEFAULT);
      const nameColor = isMe ? COLOR_ME : COLOR_DEFAULT;
      const scoreColor = isMe ? COLOR_ME : COLOR_DIM;

      // Rank
      this.listContainer.add(
        this.add.text(30, y, `${entry.rank}.`, {
          fontFamily: 'monospace',
          fontSize: '16px',
          color: rankColor,
        }).setOrigin(0, 0.5),
      );

      // Name
      const displayName = this.truncateName(entry.displayName, 14);
      const nameLabel = isMe ? `${displayName} (you)` : displayName;
      this.listContainer.add(
        this.add.text(70, y, nameLabel, {
          fontFamily: 'monospace',
          fontSize: '16px',
          color: nameColor,
          fontStyle: isMe ? 'bold' : 'normal',
        }).setOrigin(0, 0.5),
      );

      // Score
      this.listContainer.add(
        this.add.text(width - 30, y, String(entry.score), {
          fontFamily: 'monospace',
          fontSize: '16px',
          color: scoreColor,
        }).setOrigin(1, 0.5),
      );

      // Divider line
      if (i < entries.length - 1) {
        const line = this.add.rectangle(
          width / 2, y + ROW_HEIGHT / 2,
          width - 60, 1,
          0x6c4bff, 0.2,
        );
        this.listContainer.add(line);
      }
    }

    if (entries.length === 0) {
      this.listContainer.add(
        this.add.text(width / 2, startY + 40, 'No entries yet', {
          fontFamily: 'monospace',
          fontSize: '16px',
          color: COLOR_DIM,
        }).setOrigin(0.5),
      );
    }
  }

  private renderMyPosition(me: { rank: number | null; score: number } | null): void {
    if (!me || me.rank === null) {
      this.meText.setText('Play a game to get ranked!');
      this.meText.setColor(COLOR_DIM);
      return;
    }

    this.meText.setText(`Your rank: #${me.rank}  |  Score: ${me.score}`);
    this.meText.setColor(COLOR_ME);
  }

  private truncateName(name: string, maxLen: number): string {
    if (name.length <= maxLen) {
      return name;
    }
    return name.slice(0, maxLen - 1) + '\u2026';
  }

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  private goBack(): void {
    hideBackButton();
    this.scene.start(SCENE_MAIN_MENU);
  }
}
