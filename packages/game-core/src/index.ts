// Game Core — deterministic match-3 rules engine
// No dependencies on Phaser, Telegram SDK, or HTTP

// Domain
export * from './domain/Tile';
export * from './domain/Board';
export * from './domain/Match';
export * from './domain/Move';

// Engine
export * from './engine/SeededRandom';
export * from './engine/MatchFinder';
export * from './engine/Scoring';
export * from './engine/CascadeResolver';
export * from './engine/PossibleMoves';
export * from './engine/BoardGenerator';
export * from './engine/GameEngine';
