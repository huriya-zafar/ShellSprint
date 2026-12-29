import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider.jsx';

// Saves once when `when` becomes true, for signed-in students only.
export function useRecord(key, when, save) {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!user || !when) return;
    setMessage('Saving progress.');
    save(user.uid).then(() => setMessage('Progress saved.'), () => setMessage('Error: progress could not be saved. Check your connection.'));
  }, [user?.uid, key, when]);
  return user ? message : when ? 'Log in to save your progress.' : '';
}
