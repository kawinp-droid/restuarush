import Phaser from 'phaser';
import { sfx } from '../audio';
import { t } from '../i18n';
import { askRoomCode } from '../install/codeDialog';
import { makeRoomCode, openDuoLink } from '../net/duoLink';
import { rankingEnabled } from '../net/ranking';
import { getSave } from '../saveStore';
import { H, W } from '../view/layout';
import { centerView } from '../view/screen';
import { button, COLORS, nightBg, text, TXT } from '../view/ui';
import { partnerChefCfg } from '../view/chef';
import { newDuoSession, type DuoCarry } from './duoSession';

/** The duo tournament's door: create a room, join one by its code, or play with the bot. */
export class DuoHubScene extends Phaser.Scene {
  private status!: Phaser.GameObjects.Text;
  private busy = false;

  constructor() {
    super('DuoHub');
  }

  create(): void {
    centerView(this);
    nightBg(this);
    this.busy = false;
    text(this, W / 2, 90, t('duo.title'), 64, TXT.gold, true);
    text(this, W / 2, 160, t('duo.sub'), 28, TXT.soft);
    const save = getSave();
    if (save.duo.wins > 0) text(this, W / 2, 205, `🏆 ×${save.duo.wins}`, 26, TXT.gold, true);

    const online = rankingEnabled();
    if (online) {
      button(this, W / 2 - 230, 320, t('duo.create'), () => void this.create2(), { w: 400, h: 110, size: 44, fill: 0xd6336c });
      button(this, W / 2 + 230, 320, t('duo.join'), () => void this.join(), { w: 400, h: 110, size: 44, fill: COLORS.indigo });
    } else {
      text(this, W / 2, 320, t('duo.offlineNote'), 30, TXT.soft);
    }
    const run = save.duo.soloRun;
    const botLabel = run ? `${t('duo.bot')} · ${t('duo.round', { n: run.round })}` : t('duo.bot');
    button(this, W / 2, 470, botLabel, () => this.solo(), { w: 520, h: 96, size: 38, fill: COLORS.lettuce });
    text(this, W / 2, 540, t('duo.botNote'), 22, TXT.soft);
    this.status = text(this, W / 2, 600, '', 28, TXT.gold, true);
    button(this, 120, H - 60, t('common.back'), () => this.scene.start('Menu'), { w: 180, h: 70, size: 30, fill: 0xffffff });
  }

  private solo(): void {
    if (this.busy) return;
    sfx('tap');
    const session = newDuoSession(null, 'p1');
    session.ready();
    this.scene.start('Cutscene', { id: 'duo_opening', chefPartner: partnerChefCfg(getSave().chef), next: { scene: 'Duo', data: { session, link: null } satisfies DuoCarry } });
  }

  /** Create a room: a fresh code, drawn again if someone is already in it. */
  private async create2(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.status.setText(t('duo.connecting')).setColor(TXT.gold);
    for (let i = 0; i < 3; i++) {
      const code = makeRoomCode(Math.random);
      const link = await openDuoLink(code, true);
      if (!this.scene.isActive()) return void (typeof link === 'object' && link.close());
      if (typeof link === 'object') return this.lobby({ session: newDuoSession(link, 'p1'), link, code });
      if (link === 'offline') break;
    }
    this.fail('duo.offline');
  }

  private async join(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const code = await askRoomCode();
    if (!code || !this.scene.isActive()) return void (this.busy = false);
    this.status.setText(t('duo.connecting')).setColor(TXT.gold);
    const link = await openDuoLink(code, false);
    if (!this.scene.isActive()) return void (typeof link === 'object' && link.close());
    if (typeof link === 'object') return this.lobby({ session: newDuoSession(link, 'p2'), link, code });
    this.fail(link === 'full' ? 'duo.full' : link === 'notFound' ? 'duo.notFound' : 'duo.offline');
  }

  private lobby(c: DuoCarry): void {
    this.scene.start('DuoLobby', c);
  }

  private fail(key: 'duo.full' | 'duo.notFound' | 'duo.offline'): void {
    sfx('reject');
    this.busy = false;
    this.status.setText(t(key)).setColor(TXT.bad);
  }
}
