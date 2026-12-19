import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import RefreshButton from './RefreshButton';
test('refresh icon retains its accessible name and callback without submitting its surrounding form',()=>{
 const refresh=jest.fn(),submit=jest.fn(e=>e.preventDefault());render(<form onSubmit={submit}><RefreshButton label="Refresh reports" onClick={refresh}/></form>);const button=screen.getByRole('button',{name:'Refresh reports'});expect(button).toHaveAttribute('title','Refresh reports');expect(button).toHaveAttribute('type','button');expect(button.querySelector('svg')).toHaveAttribute('aria-hidden','true');expect(button.textContent).toBe('');fireEvent.click(button);expect(refresh).toHaveBeenCalledTimes(1);expect(submit).not.toHaveBeenCalled();
});
test('loading disables repeat refreshes without removing the accessible label',()=>{
 const refresh=jest.fn();const {rerender}=render(<RefreshButton label="Refresh centers" loading onClick={refresh}/>);let button=screen.getByRole('button',{name:'Refresh centers'});expect(button).toBeDisabled();expect(button).toHaveAttribute('aria-busy','true');fireEvent.click(button);expect(refresh).not.toHaveBeenCalled();rerender(<RefreshButton label="Refresh centers" onClick={refresh}/>);button=screen.getByRole('button',{name:'Refresh centers'});expect(button).not.toBeDisabled();fireEvent.click(button);expect(refresh).toHaveBeenCalledTimes(1);
});
