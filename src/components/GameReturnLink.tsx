export const gamesShelfHref = `${import.meta.env.BASE_URL}#games`;

export function GameReturnLink() {
  return <a className="game-return" href={gamesShelfHref}><span aria-hidden="true">←</span> 回遊戲選單</a>;
}
