import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Button, ButtonLink } from '../components/ui/Button';
import { FormField } from '../components/ui/FormField';
import { AlertBanner, EmptyState, Skeleton } from '../components/ui/StatusBanner';
import { getStockBadgeText } from '../components/ui/stockBadgeText';
import { ProductCard } from '../components/ui/ProductCard';
import { ProductGallery } from '../components/ui/ProductGallery';
import { DataTable } from '../components/ui/DataTable';
import { PeekingFooter } from '../components/PeekingFooter';
import { TitleArt, StarIcon } from '../components/TitleArt';
import { BagDrawer } from '../features/cart/BagDrawer';
import { useCartStore } from '../features/cart/cartStore';
import { DEFAULT_PRODUCTS } from '../config';
import { expectNoCriticalA11yViolations, renderWithProviders } from './testUtils';

describe('UI Design System & Accessibility', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    useCartStore.getState().setBagOpen(false);
  });

  it('renders Button and ButtonLink with expected variants', () => {
    const onClick = vi.fn();
    renderWithProviders(
      <div>
        <Button variant="dark" wide onClick={onClick}>
          Primary
        </Button>
        <ButtonLink variant="outline" to="/drop">
          Browse
        </ButtonLink>
      </div>
    );
    const btn = screen.getByRole('button', { name: 'Primary' });
    expect(btn).toHaveClass('cta', 'dark', 'wide');
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    const link = screen.getByRole('link', { name: 'Browse' });
    expect(link).toHaveClass('cta', 'outline');
    expect(link).toHaveAttribute('href', '/drop');
  });

  it('renders FormField with accessible error binding and passes axe', async () => {
    const { container } = renderWithProviders(
      <FormField
        label="Mobile number"
        name="mobile"
        error="Enter a 10-digit Indian mobile number"
      />
    );
    const input = screen.getByLabelText('Mobile number');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a 10-digit Indian mobile number');
    await expectNoCriticalA11yViolations(container);
  });

  it('renders AlertBanner, EmptyState, Skeleton, and TitleArt', () => {
    renderWithProviders(
      <div>
        <TitleArt />
        <StarIcon />
        <AlertBanner tone="alert">Stock changed</AlertBanner>
        <EmptyState message="Nothing here" />
        <Skeleton width={120} height={20} />
      </div>
    );
    expect(screen.getByRole('img', { name: 'Dayangaram' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Stock changed');
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('computes StockBadge labels for all phases and sold-out states', () => {
    const fan = DEFAULT_PRODUCTS['fan-tee'];
    const limited = DEFAULT_PRODUCTS['limited-edition'];

    expect(getStockBadgeText('COMING_SOON', 'fan-tee', fan, 100, false)).toBe('Coming soon');
    expect(getStockBadgeText('CLOSED', 'fan-tee', fan, 100, false)).toBe('Closed');
    expect(getStockBadgeText('OPEN', 'fan-tee', fan, 0, true)).toBe('Sold out');
    expect(getStockBadgeText('OPEN', 'limited-edition', limited, 42, false)).toBe('42 left');
    expect(getStockBadgeText('OPEN', 'fan-tee', fan, 120, false)).toContain('Fan collection');
  });

  it('renders ProductCard and passes axe', async () => {
    const { container } = renderWithProviders(
      <ProductCard
        slug="fan-tee"
        item={DEFAULT_PRODUCTS['fan-tee']}
        phase="OPEN"
        available={500}
        soldOut={false}
      />
    );
    expect(screen.getByText('Fan Tee')).toBeInTheDocument();
    expect(screen.getByText('₹499')).toBeInTheDocument();
    expect(screen.getByText('500 left · Fan collection')).toBeInTheDocument();
    await expectNoCriticalA11yViolations(container);
  });

  it('supports ProductGallery thumbnail selection, touch swipe, and modal enlarge', () => {
    const onSelectThumb = vi.fn();
    const onEnlarge = vi.fn();
    const item = DEFAULT_PRODUCTS['fan-tee'];

    renderWithProviders(
      <ProductGallery
        slug="fan-tee"
        name={item.name}
        images={item.images}
        isLimited={false}
        thumbIdx={0}
        onSelectThumb={onSelectThumb}
        onEnlarge={onEnlarge}
      />
    );

    const thumbs = screen.getAllByRole('button', { name: /view|detail/i });
    fireEvent.click(thumbs[1]);
    expect(onSelectThumb).toHaveBeenCalledWith(1);

    const mainBtn = screen.getByRole('button', { name: /Enlarge Fan Tee photo/i });
    fireEvent.touchStart(mainBtn, { touches: [{ clientX: 220 }] });
    fireEvent.touchEnd(mainBtn, { changedTouches: [{ clientX: 120 }] });
    expect(onSelectThumb).toHaveBeenCalledWith(1);

    fireEvent.click(mainBtn);
    expect(onEnlarge).toHaveBeenCalledWith(item.images[0]);
  });

  it('labels Limited Edition close-up view clearly in ProductGallery', () => {
    const item = DEFAULT_PRODUCTS['limited-edition'];
    renderWithProviders(
      <ProductGallery
        slug="limited-edition"
        name={item.name}
        images={item.images}
        isLimited
        thumbIdx={1}
        onSelectThumb={vi.fn()}
        onEnlarge={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: 'Signature & number close-up' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(
      screen.getByRole('img', { name: /Limited Edition — Signature & number close-up/i })
    ).toBeInTheDocument();
  });

  it('renders DataTable with sorting, loading, and empty states', async () => {
    type Row = { id: string; count: number };
    const cols: ColumnDef<Row, unknown>[] = [
      { accessorKey: 'id', header: 'ID' },
      { accessorKey: 'count', header: 'Count' },
    ];

    const { rerender, container } = renderWithProviders(
      <DataTable data={[]} columns={cols} loading loadingText="Loading rows…" />
    );
    expect(screen.getByText('Loading rows…')).toBeInTheDocument();

    rerender(
      <DataTable
        data={[
          { id: 'B', count: 2 },
          { id: 'A', count: 10 },
        ]}
        columns={cols}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'ID' }));
    const cells = screen.getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('A');
    await expectNoCriticalA11yViolations(container);
  });

  it('renders BagDrawer empty state, item controls, and GST summary', () => {
    useCartStore.getState().setBagOpen(true);
    const { rerender } = renderWithProviders(<BagDrawer />);
    expect(screen.getByText('Your bag is empty.')).toBeInTheDocument();

    act(() => {
      useCartStore.getState().addItem('fan-tee', 'L', 2, 10);
    });
    rerender(<BagDrawer />);
    expect(screen.getByText('Fan Tee')).toBeInTheDocument();
    expect(screen.getAllByText('₹998').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(screen.getAllByText('₹1,497').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.getByText('Your bag is empty.')).toBeInTheDocument();
  });

  it('renders interactive PeekingFooter with VJ quips, shaka wave, back-to-top, and passes axe', async () => {
    const { container } = renderWithProviders(<PeekingFooter />);
    expect(screen.getByRole('navigation', { name: 'Footer navigation' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Staff Portal' })).toHaveAttribute('href', '/staff/login');

    const vjBtn = screen.getByRole('button', { name: /VJ Siddhu peeking/i });
    fireEvent.click(vjBtn);
    expect(screen.getByRole('status')).toHaveTextContent(/Seen the Limited Edition/i);

    fireEvent.click(vjBtn);
    expect(screen.getByRole('status')).toHaveTextContent(/1,000 numbered pieces/i);

    const shakaBtn = screen.getByRole('button', { name: /shaka wave/i });
    fireEvent.click(shakaBtn);
    expect(useCartStore.getState().flashMessage).toMatch(/Adavadi mode/i);

    fireEvent.click(screen.getByRole('button', { name: 'Scroll back to top' }));
    expect(window.scrollTo).toHaveBeenCalled();

    await expectNoCriticalA11yViolations(container);
  });
});
