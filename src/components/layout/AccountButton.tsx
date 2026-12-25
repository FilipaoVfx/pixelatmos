import React, { useState } from 'react';
import { AuthModal } from '../AuthModal';
import { useAuth } from '../../hooks/useAuth';

const quiet =
  'min-h-[40px] px-3 text-[14px] font-medium text-gray-300 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brutal-neon-green';

export const AccountButton: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { user, signOut } = useAuth();
  return (
    <>
      {user ? (
        <button type="button" className={quiet} title={user.email} onClick={() => signOut()}>Sign out</button>
      ) : (
        <button type="button" className={quiet} onClick={() => setOpen(true)}>Sign in</button>
      )}
      <AuthModal isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
};
