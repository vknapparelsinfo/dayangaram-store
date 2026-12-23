import React from 'react';

export const AlertBanner: React.FC<{
  tone?: 'status' | 'alert';
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ tone = 'status', action, children }) => (
  <div className="dg-alert" role={tone}>
    <span>{children}</span>
    {action}
  </div>
);

export const Skeleton: React.FC<{
  width?: string | number;
  height?: string | number;
  style?: React.CSSProperties;
}> = ({ width = '100%', height = 18, style }) => (
  <div className="dg-skeleton" style={{ width, height, ...style }} aria-hidden="true" />
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  message: string;
  action?: React.ReactNode;
}> = ({ icon, message, action }) => (
  <div className="dg-empty-bag">
    {icon}
    <p>{message}</p>
    {action}
  </div>
);
