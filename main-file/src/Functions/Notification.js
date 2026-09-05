export const isOutsideElement = (root, target) => !root?.contains(target);
export const isEscapeKey = (event) => event.key === 'Escape';
export const getNotificationTriggerProps = (children, isOpen, toggle) => ({
  onClick: (event) => {
    children.props.onClick?.(event);
    if (!event.defaultPrevented) toggle();
  },
  'aria-haspopup': 'dialog',
  'aria-expanded': isOpen,
});
