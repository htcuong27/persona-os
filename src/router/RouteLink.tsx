import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { navigateTo } from './history';

export interface RouteLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  replace?: boolean;
  onNavigate?: () => void;
}

function isModifiedEvent(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.metaKey || event.altKey || event.ctrlKey || event.shiftKey;
}

export function RouteLink({
  to,
  replace = false,
  onNavigate,
  onClick,
  target,
  ...rest
}: RouteLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      isModifiedEvent(event) ||
      (target && target !== '_self')
    ) {
      return;
    }
    event.preventDefault();
    if (onNavigate) {
      onNavigate();
    } else {
      navigateTo(to, { replace });
    }
  };

  return <a href={to} target={target} onClick={handleClick} {...rest} />;
}
