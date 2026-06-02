import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Vibration,
} from 'react-native';

type Props = {
  // Pre-fills the input with the recipe's prep time.
  initialMinutes?: number;
};

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RecipeTimer({ initialMinutes = 0 }: Props) {
  const [minutesInput, setMinutesInput] = useState(
    initialMinutes ? String(initialMinutes) : ''
  );
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          Vibration.vibrate(600);
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running]);

  const start = () => {
    if (running) return;
    // Resume an in-progress (paused) countdown, otherwise start from the input.
    const fromInput = Math.max(0, Math.floor(Number(minutesInput) || 0)) * 60;
    const seconds = secondsLeft > 0 ? secondsLeft : fromInput;
    if (seconds <= 0) return;
    setFinished(false);
    setSecondsLeft(seconds);
    setRunning(true);
  };

  const pause = () => setRunning(false);

  const reset = () => {
    setRunning(false);
    setFinished(false);
    setSecondsLeft(0);
  };

  const startLabel = secondsLeft > 0 ? 'Resume' : 'Start';

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Cooking timer</Text>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={minutesInput}
          onChangeText={setMinutesInput}
          keyboardType="number-pad"
          placeholder="0"
          placeholderTextColor="#999"
          editable={!running}
        />
        <Text style={styles.minLabel}>min</Text>
      </View>

      <Text style={[styles.clock, finished && styles.clockDone]}>
        {formatClock(secondsLeft)}
      </Text>
      {finished ? <Text style={styles.doneText}>Time's up!</Text> : null}

      <View style={styles.buttonRow}>
        {running ? (
          <TouchableOpacity style={styles.button} onPress={pause}>
            <Text style={styles.buttonText}>Pause</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.button} onPress={start}>
            <Text style={styles.buttonText}>{startLabel}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.button, styles.resetButton]}
          onPress={reset}
        >
          <Text style={[styles.buttonText, styles.resetText]}>Reset</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#f7f7f7',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  header: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
    color: '#222',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    width: 80,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    textAlign: 'center',
  },
  minLabel: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  clock: {
    fontSize: 44,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    marginVertical: 12,
    color: '#111',
  },
  clockDone: {
    color: '#cc0000',
  },
  doneText: {
    textAlign: 'center',
    color: '#cc0000',
    fontWeight: '600',
    marginBottom: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#111',
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  resetButton: {
    backgroundColor: '#eee',
  },
  resetText: {
    color: '#333',
  },
});
