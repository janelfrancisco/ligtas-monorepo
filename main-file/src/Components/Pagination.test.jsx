import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Pagination from './Pagination';
test('shared pagination clamps pages and disables invalid navigation, including empty records',()=>{
 const change=jest.fn();const {rerender}=render(<Pagination total={21} page={1} pageSize={10} onPageChange={change} noun="accounts"/>);
 expect(screen.getByRole('button',{name:'Previous'})).toBeDisabled();fireEvent.click(screen.getByRole('button',{name:'Next'}));expect(change).toHaveBeenCalledWith(2);
 rerender(<Pagination total={21} page={9} pageSize={10} onPageChange={change} noun="audit logs"/>);expect(screen.getByText('Page 3 of 3')).toBeInTheDocument();expect(screen.getByRole('button',{name:'Next'})).toBeDisabled();expect(screen.getByText('Showing 21\u201321 of 21 audit logs')).toBeInTheDocument();
 rerender(<Pagination total={0} page={9} pageSize={10} onPageChange={change}/>);expect(screen.getByText('Showing 0\u20130 of 0 records')).toBeInTheDocument();expect(screen.getByRole('button',{name:'Previous'})).toBeDisabled();expect(screen.getByRole('button',{name:'Next'})).toBeDisabled();
});
