/**
 * Every piece of text the player sees, in Thai (default) and English. "Restuarush" and "Challenge"
 * are names and stay as they are in both. `{name}` marks a value filled in by `t()`.
 */
export type Lang = 'th' | 'en';

const th = {
  'common.back': 'กลับ',
  'common.upgrades': 'อัพเกรด',
  'common.home': 'หน้าแรก',
  'common.ranking': 'Ranking',

  'boot.tap': 'แตะเพื่อเริ่ม',

  'menu.challenge': 'Challenge',
  'menu.openShop': 'เปิดร้าน',
  'menu.soundOn': 'เสียง: เปิด',
  'menu.soundOff': 'เสียง: ปิด',
  'menu.musicOn': 'เพลง: เปิด',
  'menu.musicOff': 'เพลง: ปิด',

  'map.title': 'เลือกด่าน',

  'shop.title': 'อัพเกรดร้าน',
  'shop.level': 'ระดับ {n}/{max}',
  'shop.maxed': 'เต็มแล้ว',

  'game.go': 'เปิดร้าน!',
  'game.letsGo': 'เริ่มเลย!',
  'game.paused': 'หยุดชั่วคราว',
  'game.break': 'พักก่อน',
  'game.endlessLabel': 'เปิดร้าน · รอบ {n}',
  'game.levelLabel': 'ด่าน {n}',
  'game.target': 'เป้า {n}',
  'game.unlockAt': 'ปลดล็อก\nด่าน {n}',
  'game.resume': 'เล่นต่อ',
  'game.quitShop': 'ออกจากร้าน',
  'game.quitLevel': 'ออกจากด่าน',
  'game.quitShopNote': 'ออกกลางรอบ เงินรอบนี้จะไม่ถูกบันทึก',
  'game.quitLevelNote': 'ออกกลางด่าน รอบนี้จะไม่ถูกบันทึก',
  'game.closed': 'ปิดร้าน!',
  'game.timeUp': 'หมดเวลา!',
  'game.combo': 'คอมโบ x{n}',

  'intro.howTo.title': 'วิธีเล่น',
  'intro.howTo.body': 'แตะกล่องเนื้อเพื่อวางบนเตา พอสุกแล้วแตะพลิก สุกอีกด้านก็แตะย้ายลงจาน ใส่ขนมปังกับผักให้ตรงออเดอร์ แล้วลากจานไปให้ลูกค้า',
  'intro.fries.title': 'เมนูใหม่: เฟรนช์ฟราย!',
  'intro.fries.body': 'แตะหม้อทอด รอจนสุก แล้วลากเฟรนช์ฟรายไปเสิร์ฟ ทอดหนึ่งครั้งได้หลายที่',
  'intro.soda.title': 'เมนูใหม่: น้ำอัดลม!',
  'intro.soda.body': 'แตะตู้น้ำ รอจนเต็มแก้ว แล้วลากไปเสิร์ฟ ด่านนี้ลูกค้าเริ่มสั่งทีละหลายอย่างแล้วนะ',
  'intro.pizza.title': 'เมนูใหม่: พิซซ่า!',
  'intro.pizza.body': 'แตะแป้ง ใส่หน้าถ้าลูกค้าสั่ง ลากเข้าเตาอบ พออบเสร็จก็ลากไปเสิร์ฟ อย่าปล่อยไว้นานจนไหม้',
  'intro.icecream.title': 'เมนูใหม่: ไอศกรีม!',
  'intro.icecream.body': 'แตะเครื่องไอศกรีมได้ 1 ลูก แตะซ้ำเพิ่มทีละลูก (สูงสุด 3) หรือกดค้างให้ไหลเอง แล้วลากไปเสิร์ฟ',

  'result.level': 'ด่าน {n}',
  'result.passed': 'ผ่านแล้ว!',
  'result.failed': 'ยังไม่ผ่าน',
  'result.earned': 'ได้ {n} เหรียญ',
  'result.goalTotal': 'เป้า {target}  ·  มีทั้งหมด {total}',
  'result.keepCoins': 'เหรียญที่ได้ยังเก็บไว้ใช้อัพเกรดได้นะ',
  'result.next': 'ด่านต่อไป',
  'result.retry': 'เล่นอีกครั้ง',
  'result.round': 'เปิดร้าน · รอบ {n}',
  'result.record': 'สถิติใหม่!',
  'result.best': 'รอบดีที่สุด {best}  ·  รายได้รวม {total}',
  'result.wallet': 'มีเหรียญ {n}',
  'result.again': 'เปิดอีกรอบ',

  'rank.rename': 'แก้ชื่อร้าน',
  'rank.tabEndless': 'เปิดร้าน',
  'rank.offTitle': 'ยังไม่เปิดใช้ Ranking',
  'rank.offSub': 'เดี๋ยวเปิดให้เร็วๆ นี้ ตั้งชื่อร้านรอไว้ก่อนได้เลย',
  'rank.loading': 'กำลังโหลด...',
  'rank.offlineTitle': 'ต่อเน็ตเพื่อดูอันดับ',
  'rank.offlineSub': 'ลองใหม่อีกครั้งเมื่อออนไลน์',
  'rank.emptyTitle': 'ยังไม่มีใครติดอันดับ',
  'rank.emptyChallenge': 'เก็บดาวในโหมด Challenge แล้วกลับมาดู',
  'rank.emptyEndless': 'เปิดร้านหาเงินแล้วกลับมาดู',

  'name.title': 'ตั้งชื่อร้าน',
  'name.hint': '· ขึ้นในหน้า Ranking',
  'name.placeholder': 'เช่น ร้านอร่อยของเรา',
  'name.ok': 'ตกลง',
  'name.skip': 'ข้าม',
  'name.cancel': 'ยกเลิก',
  'name.random': 'ร้านอร่อย',

  'ios.title': 'ติดตั้งเกมลงหน้าจอ',
  'ios.step1': 'แตะปุ่มแชร์',
  'ios.step2': 'แล้วเลือก "เพิ่มไปยังหน้าจอหลัก"',
  'ios.warn': 'ถ้าเล่นใน Safari เฉยๆ เซฟอาจหายได้',
  'ios.ok': 'เข้าใจแล้ว',

  'upg.grillSpeed.name': 'เตาไฟแรง',
  'upg.grillSpeed.desc': 'เนื้อสุกเร็วขึ้น',
  'upg.grillSlots.name': 'เพิ่มช่องเตา',
  'upg.grillSlots.desc': 'ย่างได้พร้อมกันมากขึ้น',
  'upg.grillBurn.name': 'เตากันไหม้',
  'upg.grillBurn.desc': 'เนื้อไหม้ช้าลง',
  'upg.fryerSpeed.name': 'หม้อทอดเทอร์โบ',
  'upg.fryerSpeed.desc': 'ทอดเร็วขึ้น',
  'upg.fryerPortions.name': 'ตะกร้าใหญ่',
  'upg.fryerPortions.desc': 'ทอดได้ครั้งละมากขึ้น',
  'upg.decor.name': 'ตกแต่งร้าน',
  'upg.decor.desc': 'ลูกค้าใจเย็นขึ้น',
  'upg.sign.name': 'ป้ายร้านเรืองแสง',
  'upg.sign.desc': 'ได้ทิปมากขึ้น',
  'upg.sodaSpeed.name': 'ตู้น้ำแรงดันสูง',
  'upg.sodaSpeed.desc': 'กดน้ำเร็วขึ้น',
  'upg.ovenSpeed.name': 'เตาอบร้อนจัด',
  'upg.ovenSpeed.desc': 'อบพิซซ่าเร็วขึ้น',
  'upg.counter.name': 'ขยายเคาน์เตอร์',
  'upg.counter.desc': 'รับลูกค้าได้ 4 คน',
  'upg.plate2.name': 'จานใบที่ 2',
  'upg.plate2.desc': 'ประกอบเบอร์เกอร์ได้ 2 จาน',
  'upg.soda2.name': 'ตู้น้ำหัวที่ 2',
  'upg.soda2.desc': 'กดน้ำได้ 2 แก้ว',
  'upg.oven2.name': 'เตาอบใบที่ 2',
  'upg.oven2.desc': 'อบพิซซ่าได้ 2 ถาด',
  'upg.ice2.name': 'ไอศกรีมช่องที่ 2',
  'upg.ice2.desc': 'ทำได้ 2 โคน',
  'upg.openHours.name': 'ขยายเวลาเปิดร้าน',
  'upg.openHours.desc': 'โหมดเปิดร้าน +10 วิ',
};

export type TextKey = keyof typeof th;

const en: Record<TextKey, string> = {
  'common.back': 'Back',
  'common.upgrades': 'Upgrades',
  'common.home': 'Home',
  'common.ranking': 'Ranking',

  'boot.tap': 'Tap to start',

  'menu.challenge': 'Challenge',
  'menu.openShop': 'Open Shop',
  'menu.soundOn': 'Sound: On',
  'menu.soundOff': 'Sound: Off',
  'menu.musicOn': 'Music: On',
  'menu.musicOff': 'Music: Off',

  'map.title': 'Choose a Level',

  'shop.title': 'Shop Upgrades',
  'shop.level': 'Lv {n}/{max}',
  'shop.maxed': 'Maxed',

  'game.go': 'Open!',
  'game.letsGo': "Let's go!",
  'game.paused': 'Paused',
  'game.break': 'Taking a break',
  'game.endlessLabel': 'Open Shop · Round {n}',
  'game.levelLabel': 'Level {n}',
  'game.target': 'Goal {n}',
  'game.unlockAt': 'Unlocks at\nlevel {n}',
  'game.resume': 'Resume',
  'game.quitShop': 'Close shop',
  'game.quitLevel': 'Quit level',
  'game.quitShopNote': "Leaving now won't save this round's coins",
  'game.quitLevelNote': "Leaving now won't save this try",
  'game.closed': 'Closed!',
  'game.timeUp': "Time's up!",
  'game.combo': 'Combo x{n}',

  'intro.howTo.title': 'How to play',
  'intro.howTo.body': 'Tap the patty box to put a patty on the grill. Tap to flip it when cooked, then tap again to move it to a plate. Add the bun and toppings the order asks for, then drag the plate to the customer.',
  'intro.fries.title': 'New: French fries!',
  'intro.fries.body': 'Tap the fryer, wait until the fries are done, then drag them to the customer. One batch makes several servings.',
  'intro.soda.title': 'New: Soda!',
  'intro.soda.body': 'Tap the soda machine, wait for the cup to fill, then drag it to the customer. From now on customers order several things at once.',
  'intro.pizza.title': 'New: Pizza!',
  'intro.pizza.body': 'Tap the dough, add toppings if the customer wants them, drag it into the oven, then serve it when it is done. Don\'t leave it too long or it burns.',
  'intro.icecream.title': 'New: Ice cream!',
  'intro.icecream.body': 'Tap the ice cream machine for one scoop, tap again for more (up to 3) or hold it down, then drag the cone to the customer.',

  'result.level': 'Level {n}',
  'result.passed': 'Cleared!',
  'result.failed': 'Not yet!',
  'result.earned': '+{n} coins',
  'result.goalTotal': 'Goal {target}  ·  Total {total}',
  'result.keepCoins': 'You keep these coins for upgrades',
  'result.next': 'Next level',
  'result.retry': 'Try again',
  'result.round': 'Open Shop · Round {n}',
  'result.record': 'New record!',
  'result.best': 'Best round {best}  ·  Total earned {total}',
  'result.wallet': 'Coins {n}',
  'result.again': 'Open again',

  'rank.rename': 'Rename shop',
  'rank.tabEndless': 'Open Shop',
  'rank.offTitle': 'Ranking is not on yet',
  'rank.offSub': 'Coming soon. You can name your shop now',
  'rank.loading': 'Loading...',
  'rank.offlineTitle': 'Go online to see the ranking',
  'rank.offlineSub': 'Try again when you are connected',
  'rank.emptyTitle': 'No one is ranked yet',
  'rank.emptyChallenge': 'Earn stars in Challenge, then come back',
  'rank.emptyEndless': 'Open your shop and earn coins, then come back',

  'name.title': 'Name your shop',
  'name.hint': '· shown on the Ranking',
  'name.placeholder': 'e.g. Our Tasty Shop',
  'name.ok': 'OK',
  'name.skip': 'Skip',
  'name.cancel': 'Cancel',
  'name.random': 'Tasty Shop',

  'ios.title': 'Install the game',
  'ios.step1': 'Tap the Share button',
  'ios.step2': 'then choose "Add to Home Screen"',
  'ios.warn': 'Playing in Safari only may lose your save',
  'ios.ok': 'Got it',

  'upg.grillSpeed.name': 'Hot Grill',
  'upg.grillSpeed.desc': 'Patties cook faster',
  'upg.grillSlots.name': 'More Grill Space',
  'upg.grillSlots.desc': 'Grill more at once',
  'upg.grillBurn.name': 'No-Burn Grill',
  'upg.grillBurn.desc': 'Patties burn slower',
  'upg.fryerSpeed.name': 'Turbo Fryer',
  'upg.fryerSpeed.desc': 'Fries cook faster',
  'upg.fryerPortions.name': 'Big Basket',
  'upg.fryerPortions.desc': 'More fries per batch',
  'upg.decor.name': 'Shop Decor',
  'upg.decor.desc': 'Customers wait longer',
  'upg.sign.name': 'Neon Sign',
  'upg.sign.desc': 'Bigger tips',
  'upg.sodaSpeed.name': 'Fast Soda Tap',
  'upg.sodaSpeed.desc': 'Cups fill faster',
  'upg.ovenSpeed.name': 'Hot Oven',
  'upg.ovenSpeed.desc': 'Pizza bakes faster',
  'upg.counter.name': 'Bigger Counter',
  'upg.counter.desc': 'Serve 4 customers',
  'upg.plate2.name': 'Second Plate',
  'upg.plate2.desc': 'Build 2 burgers at once',
  'upg.soda2.name': 'Second Soda Tap',
  'upg.soda2.desc': 'Fill 2 cups at once',
  'upg.oven2.name': 'Second Oven',
  'upg.oven2.desc': 'Bake 2 pizzas at once',
  'upg.ice2.name': 'Second Ice Cream Tap',
  'upg.ice2.desc': 'Make 2 cones at once',
  'upg.openHours.name': 'Longer Hours',
  'upg.openHours.desc': 'Open Shop +10 sec',
};

export const STRINGS: Record<Lang, Record<TextKey, string>> = { th, en };

let lang: Lang = 'th';

export function getLang(): Lang {
  return lang;
}

export function setLang(l: Lang): void {
  lang = l;
  if (typeof document !== 'undefined') document.documentElement.lang = l;
}

/** Text for `key` in the current language, with `{name}` placeholders filled from `vars`. */
export function t(key: TextKey | `upg.${string}.${'name' | 'desc'}`, vars: Record<string, string | number> = {}): string {
  const s = STRINGS[lang][key as TextKey] ?? STRINGS.th[key as TextKey] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
