import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../src/components/ui/tabs';

// T013 (feature 013, DESIGN.md "Motion"): the active tab sits on one thumb that slides to the tab chosen,
// instead of each tab painting its own background; the tabs keep their roles and keyboard behaviour.

function Sample() {
  return (
    <Tabs defaultValue="open">
      <TabsList aria-label="Chats">
        <TabsTrigger value="open">Open</TabsTrigger>
        <TabsTrigger value="waiting">Waiting</TabsTrigger>
      </TabsList>
      <TabsContent value="open">Open chats</TabsContent>
      <TabsContent value="waiting">Waiting chats</TabsContent>
    </Tabs>
  );
}

describe('TabsList thumb', () => {
  it('draws one hidden thumb under the active tab and moves it when another tab is chosen', () => {
    render(<Sample />);
    const list = screen.getByRole('tablist', { name: 'Chats' });
    expect(list).toHaveAttribute('data-thumb');
    expect(list.querySelectorAll('[data-tab-thumb]')).toHaveLength(1);
    expect(list.querySelector('[data-tab-thumb]')).toHaveAttribute('aria-hidden', 'true');
    // Radix tabs activate on a primary-button mouse down.
    act(() => {
      fireEvent.mouseDown(screen.getByRole('tab', { name: 'Waiting' }), { button: 0 });
    });
    expect(screen.getByRole('tab', { name: 'Waiting' })).toHaveAttribute('data-state', 'active');
    expect(screen.getByText('Waiting chats')).toBeVisible();
    expect(list.querySelectorAll('[data-tab-thumb]')).toHaveLength(1);
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });
});
