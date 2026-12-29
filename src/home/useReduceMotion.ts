import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// True when the person has asked their device for less animation.
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => active && setReduce(on));
    return () => {
      active = false;
    };
  }, []);
  return reduce;
}
