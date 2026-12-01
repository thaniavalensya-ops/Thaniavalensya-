import { useState } from 'react';

interface KolAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function KolAvatar({ name, avatarUrl, size = 'md' }: KolAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-xs rounded-xl'
      : size === 'lg'
        ? 'w-14 h-14 text-base rounded-2xl'
        : 'w-11 h-11 text-sm rounded-xl';

  if (avatarUrl && !imgError) {
    return (
      <img
        src={avatarUrl}
        alt={`Foto profil ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} object-cover shrink-0 border border-[#B9A1FF]/40 shadow-sm`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} shrink-0 flex items-center justify-center font-display font-semibold text-[#3B236E] border border-[#B9A1FF]/40 shadow-sm`}
      style={{
        background: 'linear-gradient(135deg, rgba(185, 161, 255, 0.55) 0%, rgba(245, 197, 232, 0.65) 100%)',
      }}
    >
      {initials || 'KA'}
    </div>
  );
}
