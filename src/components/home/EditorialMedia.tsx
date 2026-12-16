import React, { useState } from 'react';
import { Building2 } from 'lucide-react';

interface EditorialPhotoProps {
  src: string;
  alt: string;
  focalPoint?: string;
  className?: string;
  imgClassName?: string;
  overlayClassName?: string;
  eager?: boolean;
  children?: React.ReactNode;
}

export const EditorialPhoto: React.FC<EditorialPhotoProps> = ({
  src,
  alt,
  focalPoint = '50% 50%',
  className = '',
  imgClassName = '',
  overlayClassName = 'bg-gradient-to-t from-[#10233F]/55 via-[#10233F]/15 to-transparent',
  eager = false,
  children,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#10233F] ${className}`}>
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#10233F] via-[#173054] to-[#1F2933] animate-pulse"
        />
      )}

      {failed ? (
        <div className="absolute inset-0 bg-gradient-to-br from-[#10233F] via-[#142C4B] to-[#0B192E] flex items-center justify-center">
          <Building2 className="w-8 h-8 text-[#A07F4F]/60" aria-hidden="true" />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{ objectPosition: focalPoint }}
          className={`w-full h-full object-cover saturate-[0.86] contrast-[1.03] transition-[opacity,filter,transform] duration-700 ease-out ${
            loaded ? 'opacity-100 blur-0 scale-100' : 'opacity-0 blur-sm scale-[1.03]'
          } ${imgClassName}`}
        />
      )}

      {overlayClassName && (
        <div aria-hidden="true" className={`absolute inset-0 pointer-events-none ${overlayClassName}`} />
      )}

      {children}
    </div>
  );
};
