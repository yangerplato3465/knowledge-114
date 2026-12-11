import { Icon } from './Icon';

export const gamesShelfHref = `${import.meta.env.BASE_URL}#games`;

export function GameReturnLink() {
  return <a className="game-frame-control game-return" href={gamesShelfHref} aria-label="回遊戲選單" title="回遊戲選單">
    <Icon name="back" />
  </a>;
}
