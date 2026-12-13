import Phaser from 'phaser';
import { sfx } from '../audio';
import { QUALIFY } from '../core/duo/config';
import { qualifies } from '../core/duo/tournament';
import { t, type TextKey } from '../i18n';
import { postDuoChampion } from '../net/duoBoard';
import { getSave } from '../saveStore';
import { H, W } from '../view/layout';
import { centerView } from '../view/screen';
import { burst, button, COLORS, nightBg, panel, setButtonEnabled, text, TXT } from '../view/ui';
import { versionOverlay } from './duoOverlays';
import type { DuoCarry } from './duoSession';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

/** After a round: the standings, then on to the next round, a replay of this one, or the title. */
export class DuoResultScene extends Phaser.Scene {
  private c!: DuoCarry & { prize: number };
  private status!: Phaser.GameObjects.Text;
  private startBtn: Phaser.GameObjects.Container | null = null;
  private shownVersion = false;

  constructor() {
    super('DuoResult');
  }

  init(c: DuoCarry & { prize: number }): void {
    this.c = c;
    this.startBtn = null;
    this.shownVersion = false;
  }

  create(): void {
    centerView(this);
    nightBg(this);
    const s = this.c.session;
    const round = s.round;
    const champion = s.phase === 'champion';
    const through = qualifies(round, s.table);
    text(this, W / 2, 56, tx('duo.standings', { round: tx(`duo.roundName.${round}`) }), 40, TXT.gold, true);
    text(this, W / 2, 100, tx('duo.places', { n: QUALIFY[round] }), 22, TXT.soft);

    // the table: our team is highlighted; a line under the last place that goes through
    const top = 130;
    const rowH = Math.min(70, 300 / Math.max(1, s.table.length));
    panel(this, W / 2 - 190, top + (rowH * s.table.length) / 2 + 6, 700, rowH * s.table.length + 24, COLORS.panel);
    const save = getSave();
    const partnerName = s.withBot ? tx('duo.botName') : s.partner.name;
    s.table.forEach((r, i) => {
      const y = top + 18 + rowH * i + rowH / 2;
      const g = this.add.graphics();
      g.fillStyle(r.me ? COLORS.tomato : i % 2 ? 0x463a80 : 0x3f3476, 1).fillRoundedRect(W / 2 - 530, y - rowH / 2 + 4, 680, rowH - 8, 14);
      text(this, W / 2 - 494, y, String(i + 1), 28, TXT.main, true);
      const name = r.me ? `${tx('duo.us')} · ${[save.shopName, partnerName].filter(Boolean).join(' + ')}` : tx(`duo.team.${r.id}`);
      text(this, W / 2 - 460, y, name, 24, TXT.main, r.me).setOrigin(0, 0.5);
      text(this, W / 2 + 130, y, String(r.score), 28, r.me ? '#ffffff' : TXT.gold, true).setOrigin(1, 0.5);
      if (i === QUALIFY[round] - 1 && i < s.table.length - 1) {
        g.lineStyle(3, 0x5ee07a, 1).lineBetween(W / 2 - 530, y + rowH / 2, W / 2 + 150, y + rowH / 2);
      }
    });

    // the verdict on the right
    const vx = W / 2 + 390;
    const title = champion ? tx('duo.champion') : through ? tx('duo.pass') : tx('duo.fail');
    text(this, vx, 230, title, champion ? 52 : 36, champion || through ? TXT.good : TXT.bad, true).setWordWrapWidth(380).setAlign('center');
    if (this.c.prize > 0) text(this, vx, 320, tx('duo.prize', { n: this.c.prize.toLocaleString('en-US') }), 40, TXT.gold, true);
    const total = (s.run?.total ?? 0) + (champion ? s.shared.score : 0);
    if (champion) text(this, vx, 380, tx('duo.total', { n: total }), 28, '#ffffff', true);
    sfx(champion || through ? 'win' : 'lose');
    if (champion) {
      burst(this, vx, 230, 30);
      this.time.addEvent({ delay: 700, repeat: 4, callback: () => burst(this, vx + Phaser.Math.Between(-150, 150), 200, 18) });
      // the host keeps the run, so the host posts the team's title once
      if (s.isHost && !this.c.test) {
        void postDuoChampion({
          team_name: `${save.shopName ?? tx('duo.us')} + ${partnerName}`.slice(0, 60),
          p1_name: (save.shopName ?? tx('duo.us')).slice(0, 30), p1_avatar: save.avatar,
          p2_name: partnerName.slice(0, 30), p2_avatar: s.withBot ? null : s.partner.avatar,
          with_bot: s.withBot || (s.run?.withBot ?? false), total_score: Math.max(1, total),
        });
      }
    }

    this.status = text(this, vx, 520, '', 24, TXT.soft, true);
    if (!champion) {
      const go = button(this, vx, 600, through ? tx('duo.next') : tx('duo.retry'), () => {
        sfx('tap');
        s.ready();
        // solo: nobody else to wait for, start the next round straight away
        if (!this.c.link) s.startMatch();
        setButtonEnabled(go, false, COLORS.grey);
        if (this.c.link) this.status.setText(tx('duo.readyWait'));
      }, { w: 340, h: 92, size: 38, fill: through ? COLORS.lettuce : COLORS.tomato });
    }
    button(this, champion ? vx : 120, champion ? 600 : H - 60, tx('duo.home'), () => {
      this.c.link?.close();
      this.scene.start('Menu');
    }, { w: champion ? 300 : 180, h: champion ? 92 : 70, size: 30, fill: 0xffffff });
  }

  update(_t: number, deltaMs: number): void {
    const s = this.c.session;
    s.tick(Math.min(deltaMs, 100) / 1000);
    if (s.phase === 'countdown' || s.phase === 'playing') {
      this.scene.start('Duo', { session: s, link: this.c.link, code: this.c.code, test: this.c.test });
      return;
    }
    if (s.phase === 'versionMismatch' && !this.shownVersion) {
      this.shownVersion = true;
      versionOverlay(this);
    }
    // both ready for the next round: the host presses start here too (the guest waits above)
    if (s.canStart && !this.startBtn) {
      this.startBtn = button(this, W / 2 + 390, 600, tx('duo.startGame'), () => {
        sfx('tap');
        s.startMatch();
      }, { w: 340, h: 92, size: 38, fill: COLORS.lettuce });
      this.status.setText('');
    }
  }
}
