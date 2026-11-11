import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import CenterActionDialog from './CenterActionDialog';

test('Escape closes the topmost popup without closing an underlying window dialog', () => {
  const onClose = jest.fn(), underlyingClose = jest.fn();
  window.addEventListener('keydown', underlyingClose);
  const view = render(<CenterActionDialog title="Update unsuccessful" message="Please try again." type="error" onClose={onClose} />);
  expect(screen.getByRole('button', {name:'Done'})).toHaveFocus();
  fireEvent.keyDown(screen.getByRole('button', {name:'Done'}), {key:'Escape'});
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(underlyingClose).not.toHaveBeenCalled();
  view.unmount();
  window.removeEventListener('keydown', underlyingClose);
});
