import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'El correo electrónico no es válido.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Correo o contraseña incorrectos.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Esperá unos minutos e intentá de nuevo.';
    case 'auth/network-request-failed':
      return 'Sin conexión a internet. Revisá tu red e intentá de nuevo.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/requires-recent-login':
      return 'Por seguridad, cerrá sesión y volvé a entrar antes de cambiar la contraseña.';
    default:
      return err instanceof Error ? err.message : 'Error de autenticación.';
  }
}

export function getDisplayName(user: User): string {
  return user.displayName?.trim() || user.email?.split('@')[0] || 'Usuario';
}

export const authService = {
  onAuthChange(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, callback);
  },

  obtenerUsuarioActual(): User | null {
    return auth.currentUser;
  },

  async login(
    emailInput: string,
    passwordInput: string
  ): Promise<{ ok: boolean; user?: User; error?: string }> {
    const email = emailInput.trim();
    if (!email || !passwordInput) {
      return { ok: false, error: 'Completá correo y contraseña.' };
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, email, passwordInput);
      return { ok: true, user: cred.user };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  },

  async logout(): Promise<void> {
    await signOut(auth);
  },

  async actualizarPerfilYPassword(input: {
    passwordActual: string;
    nuevoNombre: string;
    nuevaPassword?: string;
  }): Promise<{ ok: boolean; nombre?: string; error?: string }> {
    const user = auth.currentUser;
    if (!user || !user.email) {
      return { ok: false, error: 'No hay una sesión activa.' };
    }

    const nuevoNombre = input.nuevoNombre.trim();
    if (!nuevoNombre) {
      return { ok: false, error: 'El nombre no puede estar vacío.' };
    }

    if (!input.passwordActual) {
      return { ok: false, error: 'Ingresá tu contraseña actual para confirmar.' };
    }

    if (input.nuevaPassword && input.nuevaPassword.trim().length < 6) {
      return { ok: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' };
    }

    try {
      const cred = EmailAuthProvider.credential(user.email, input.passwordActual);
      await reauthenticateWithCredential(user, cred);

      if (nuevoNombre !== user.displayName) {
        await updateProfile(user, { displayName: nuevoNombre });
      }

      if (input.nuevaPassword?.trim()) {
        await updatePassword(user, input.nuevaPassword.trim());
      }

      return { ok: true, nombre: nuevoNombre };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  },
};
