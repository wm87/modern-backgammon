import type { LogEntry, Mode, Session } from '../app/session';
import { canEndTurn } from '../core/game';
import type { GameResult, Move, Player } from '../core/types';

const COLOR_NAMES: Readonly<Record<Player, string>> = { white: 'Weiß', black: 'Schwarz' };
const WIN_NAMES = { single: 'einfacher Sieg', gammon: 'Gammon', backgammon: 'Backgammon' } as const;

export function playerName(player: Player, mode: Mode): string {
  if (mode === 'local') return COLOR_NAMES[player];
  return player === 'white' ? 'Du' : 'Computer';
}

export function formatCheckers(player: Player, count: number): string {
  if (count === 0) return 'leer';
  if (count === 1) return player === 'white' ? '1 weißer Stein' : '1 schwarzer Stein';
  return `${count} ${player === 'white' ? 'weiße' : 'schwarze'} Steine`;
}

export function formatMove({ from, to }: Move): string {
  const start = from === 'bar' ? 'Bar' : from + 1;
  const end = to === 'off' ? 'Aus' : to + 1;
  return `${start}→${end}`;
}

export function formatLogEntry({ player, dice, moves }: LogEntry, mode: Mode): string {
  const played = moves.length > 0 ? moves.map(formatMove).join(', ') : 'kein Zug möglich';
  return `${playerName(player, mode)} (${dice.join('-')}): ${played}`;
}

export function formatWinner({ winner }: GameResult, mode: Mode): string {
  if (mode === 'computer' && winner === 'white') return 'Du hast gewonnen!';
  return `${playerName(winner, mode)} hat gewonnen!`;
}

export function formatWinKind({ kind, points }: GameResult): string {
  return `${WIN_NAMES[kind]}, ${points} ${points === 1 ? 'Punkt' : 'Punkte'}`;
}

/** The first turn is played with the opening roll, won by the higher die. */
function formatOpening({ game, settings }: Session, isComputerTurn: boolean): string {
  const dice = game.dice ?? [];
  const roll = `${Math.max(...dice)} zu ${Math.min(...dice)}`;
  if (isComputerTurn) return `Der Computer beginnt mit ${roll}.`;
  const isAgainstComputer = settings.mode === 'computer';
  const start = isAgainstComputer ? 'Du beginnst' : `${COLOR_NAMES[game.current]} beginnt`;
  return `${start} mit ${roll}. Wähle einen Stein.`;
}

export function formatStatus(
  session: Session,
  isComputerTurn: boolean,
  hasSource: boolean,
): string {
  const { game, settings, turnMoves, log } = session;
  switch (game.phase) {
    case 'opening':
      return game.dice
        ? 'Gleichstand! Bitte noch einmal würfeln.'
        : 'Startwurf: Der höhere Würfel beginnt.';
    case 'roll':
      if (isComputerTurn) return 'Der Computer würfelt …';
      return settings.mode === 'computer'
        ? 'Du bist am Zug. Bitte würfeln.'
        : `${COLOR_NAMES[game.current]} ist am Zug. Bitte würfeln.`;
    case 'move':
      if (canEndTurn(game) && turnMoves.length === 0) return 'Kein Zug möglich.';
      if (log.length === 0 && turnMoves.length === 0 && !hasSource) {
        return formatOpening(session, isComputerTurn);
      }
      if (isComputerTurn) return 'Der Computer zieht …';
      if (canEndTurn(game)) return 'Zug beenden oder zurücknehmen?';
      return hasSource ? 'Wähle das Ziel.' : 'Wähle einen Stein.';
    case 'over':
      return game.result ? formatWinner(game.result, settings.mode) : '';
  }
}
