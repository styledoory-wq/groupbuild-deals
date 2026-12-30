import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PremiumCategoryTile } from './PremiumCategoryTile';
import { DEFAULT_CATALOG_ICON } from '@/lib/premiumStageIcons';

describe('catalog service navigation', () => {
  it('retains access to categories with no suppliers and shows their actual availability', () => {
    const open = vi.fn();
    render(<PremiumCategoryTile title="מטבחים" count={0} onClick={open} />);
    fireEvent.click(screen.getByRole('button', { name: 'מטבחים בקרוב' }));
    expect(open).toHaveBeenCalledOnce();
  });
  it('falls back from a missing responsive image without retrying the broken candidate', () => {
    const { container } = render(<PremiumCategoryTile title="מטבחים" iconSrc="/assets/catalog-realistic/missing.webp" count={3} />);
    const img = container.querySelector('img')!;
    expect(img.getAttribute('srcset')).toContain('missing-320.webp');
    fireEvent.error(img);
    expect(img.getAttribute('srcset')).toBeNull();
    expect(img.getAttribute('src')).toBe("/assets/catalog-realistic/missing.webp");
    fireEvent.error(img);
    expect(img.getAttribute('src')).toBe(DEFAULT_CATALOG_ICON);
    expect(screen.getByText('3 קטגוריות')).toBeInTheDocument();
  });
});

