import React from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type ButtonVariant = 'dark' | 'outline' | 'link';

const variantClass = (variant: ButtonVariant, wide?: boolean) => {
  if (variant === 'link') return 'under';
  return `cta ${variant}${wide ? ' wide' : ''}`;
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  wide?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'dark',
  wide = false,
  className = '',
  type = 'button',
  children,
  ...rest
}) => (
  <button
    type={type}
    className={`${variantClass(variant, wide)} ${className}`.trim()}
    {...rest}
  >
    {children}
  </button>
);

export interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  wide?: boolean;
}

export const ButtonLink: React.FC<ButtonLinkProps> = ({
  variant = 'dark',
  wide = false,
  className = '',
  children,
  ...rest
}) => (
  <Link className={`${variantClass(variant, wide)} ${className}`.trim()} {...rest}>
    {children}
  </Link>
);
