import React, { ReactNode, useCallback, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, PanResponderGestureState, PanResponderInstance, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';

interface SwipeToDeleteProps {
  children: ReactNode;
  onDeletePress: () => void;
  testID?: string;
  deleteLabel?: string;
  onOpenChange?: (open: boolean) => void;
}

export default function SwipeToDelete({ children, onDeletePress, testID, deleteLabel, onOpenChange }: SwipeToDeleteProps) {
  const RIGHT_ACTION_WIDTH = 112;
  const translateX = useRef<Animated.Value>(new Animated.Value(0)).current;
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const setOpen = useCallback((open: boolean) => {
    setIsOpen(open);
    onOpenChange?.(open);
  }, [onOpenChange]);

  const animateTo = useCallback((toValue: number) => {
    console.log('[SwipeToDelete] animateTo', { toValue });
    Animated.timing(translateX, {
      toValue,
      duration: 200,
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => {
      setOpen(toValue !== 0);
    });
  }, [translateX, setOpen]);

  const onRelease = useCallback((gestureState: PanResponderGestureState) => {
    const shouldOpen = Math.abs(gestureState.dx) > RIGHT_ACTION_WIDTH / 3 && gestureState.dx < 0;
    console.log('[SwipeToDelete] onRelease', { dx: gestureState.dx, shouldOpen });
    if (shouldOpen) {
      animateTo(-RIGHT_ACTION_WIDTH);
    } else {
      animateTo(0);
    }
  }, [animateTo]);

  const panResponder: PanResponderInstance = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, gestureState) => {
          const dx = Math.abs(gestureState.dx);
          const dy = Math.abs(gestureState.dy);
          const shouldSet = dx > 6 && dx > dy;
          if (shouldSet) console.log('[SwipeToDelete] start pan responder');
          return shouldSet;
        },
        onPanResponderMove: (_evt, gestureState) => {
          let x = gestureState.dx;
          if (x > 0) x = 0;
          if (x < -RIGHT_ACTION_WIDTH) x = -RIGHT_ACTION_WIDTH;
          translateX.setValue(x);
        },
        onPanResponderRelease: (_evt, gestureState) => onRelease(gestureState),
        onPanResponderTerminate: (_evt, gestureState) => onRelease(gestureState),
      }),
    [onRelease, translateX]
  );

  return (
    <View style={styles.rowContainer} testID={testID}>
      <View style={[styles.rightActionContainer, { width: RIGHT_ACTION_WIDTH }]}> 
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={deleteLabel ?? 'Delete'}
          onPress={onDeletePress}
          style={styles.deleteAction}
          testID={testID ? `${testID}-delete-action` : undefined}
          activeOpacity={0.9}
        >
          <Trash2 size={26} color="#fff" />
        </TouchableOpacity>
      </View>

      <Animated.View
        style={[styles.swipeable, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        {children}
        {isOpen && (
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            onPress={() => animateTo(0)}
            activeOpacity={1}
            testID={testID ? `${testID}-overlay` : undefined}
          />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  rowContainer: {
    position: 'relative',
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
  rightActionContainer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#e94560',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteAction: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },

  swipeable: {
    position: 'relative',
    zIndex: 1,
    backgroundColor: 'transparent',
  },
});