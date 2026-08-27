import {
  GET205_REFERENCE_NATIVE_LAYOUT,
  GET205_REFERENCE_NATIVE_MOVEMENT_CONTRACT,
} from '../../../game/level0/art/get205ReferenceNativeCity';
import {
  GET205_LAYOUT_V8,
  GET205_LAYOUT_V8_MOVEMENT_CONTRACT,
} from '../../../game/level0/layout/get205LayoutV8';
import type { Level0LayoutContract } from '../../../game/level0/layout/types';

/** The accepted production v6 contract remains the normal-route authority. */
export const LEVEL0_LAYOUT_CONTRACT = GET205_REFERENCE_NATIVE_LAYOUT;

export const isLevel0LayoutRecoveryRoute = (search?: string): boolean => {
  const source = search ?? (typeof window === 'undefined' ? '' : window.location.search);
  return new URLSearchParams(source).get('visualTreatment') === 'get205-layout-v8';
};

export const resolveLevel0LayoutContract = (
  search?: string
): Level0LayoutContract => {
  return isLevel0LayoutRecoveryRoute(search) ? GET205_LAYOUT_V8 : LEVEL0_LAYOUT_CONTRACT;
};

export const resolveLevel0MovementContract = (
  search?: string
): Level0LayoutContract => {
  return isLevel0LayoutRecoveryRoute(search)
    ? GET205_LAYOUT_V8_MOVEMENT_CONTRACT
    : GET205_REFERENCE_NATIVE_MOVEMENT_CONTRACT;
};

/** One page-stable geometry selection for the lifetime of the Phaser scene. */
export const LEVEL0_ACTIVE_LAYOUT_CONTRACT = resolveLevel0LayoutContract();
export const LEVEL0_ACTIVE_MOVEMENT_CONTRACT = resolveLevel0MovementContract();
