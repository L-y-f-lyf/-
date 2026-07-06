import logoUrl from '../../../logo.svg';

interface AppLogoProps {
  className?: string;
  imageClassName?: string;
}

export const AppLogo = ({ className = '', imageClassName = '' }: AppLogoProps) => (
  <div className={`flex items-center justify-center overflow-hidden bg-white ${className}`}>
    <img src={logoUrl} alt="话术助手" className={`h-full w-full object-contain ${imageClassName}`} />
  </div>
);
