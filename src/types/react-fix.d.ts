// React 19 compatibility fix for @types/react 18.3.3
declare module 'react' {
  export * from '@types/react/index';
  export function useState<T>(initialState: T | (() => T)): [T, (value: T | ((prev: T) => T)) => void];
  export function useEffect(effect: () => void | (() => void), deps?: any[]): void;
  export function useRef<T>(initialValue: T | null): { current: T | null };
  export function useCallback<T extends (...args: any[]) => any>(callback: T, deps: any[]): T;
  export function useMemo<T>(factory: () => T, deps: any[]): T;
  
  export interface MouseEvent<T = Element> extends SyntheticEvent<T, NativeMouseEvent> {
    clientX: number;
    clientY: number;
    preventDefault(): void;
    stopPropagation(): void;
  }
  
  export interface TouchEvent<T = Element> extends SyntheticEvent<T, NativeTouchEvent> {
    touches: TouchList;
    preventDefault(): void;
    stopPropagation(): void;
  }
  
  export interface ErrorInfo {
    componentStack: string;
  }
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      div: any;
      h1: any;
      h2: any;
      h3: any;
      p: any;
      button: any;
      canvas: any;
      span: any;
      br: any;
      [elemName: string]: any;
    }
  }
}
