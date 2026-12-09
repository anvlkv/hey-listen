/// <reference types="vite/client" />

/** Compile-time flag from `vite.config.ts` (`define`): `true` only in the E2E build. */
declare const __HEYLISTEN_E2E__: boolean;

// The solid-flow package ships a CSS entry (`./styles`) without type declarations.
declare module "@dschz/solid-flow/styles";
