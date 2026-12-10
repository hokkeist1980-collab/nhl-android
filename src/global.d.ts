/// <reference types="node" />

declare module "*.png" {
  const value: number;
  export default value;
}

// Local workspace node_modules may be incomplete (RN types_generated missing).
// This shim keeps project typecheck runnable in that environment.
declare module "react-native";
