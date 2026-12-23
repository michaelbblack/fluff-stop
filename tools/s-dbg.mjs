export default async p => {
  console.log(
    JSON.stringify(
      await p.evaluate(() => {
        __game.setSlots(['k1', 'k2']);
        __game.go('choose');
        __game.adv(0.5);
        __game.go('plan');
        __game.adv(0.5);
        __game.go('intro');
        __game.adv(3);
        const S = __game.S;
        const o = [__game.mode, S.time, S.guests.map(g => [g.state, g.x, g.z]), S.arriveIn, S.next, S.book.length];
        __game.bots(true);
        __game.adv(20);
        return [
          o,
          S === __game.S,
          __game.S.guests.map(g => [g.name, g.state]),
          __game.S.players.map(p => [p.x, p.z, p.item, p.role]),
        ];
      }),
    ),
  );
};
