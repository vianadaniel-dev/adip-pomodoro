import { MODE_META, type PomodoroMode } from '../types/pomodoro';

export type NotificationStatus = NotificationPermission | 'unsupported';

export function getNotificationStatus(): NotificationStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationStatus> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  return Notification.requestPermission();
}

export function sendCompletionNotification(
  completedMode: PomodoroMode,
  nextMode: PomodoroMode
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return;
  }
  if (Notification.permission !== 'granted') {
    return;
  }

  const title =
    completedMode === 'focus'
      ? '¡Bloque de enfoque completado!'
      : '¡Descanso terminado!';

  const body = `Siguiente bloque: ${MODE_META[nextMode].label}.`;

  try {
    new Notification(title, {
      body,
      icon: '/favicon.svg',
      tag: 'adip-pomodoro-cycle',
    });
  } catch {
    // Ignore environments where Notification constructor is restricted
  }
}
