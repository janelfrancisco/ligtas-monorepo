import React from 'react'
import '../Components/ModulePlaceholder.css'

const ModulePlaceholder = ({ title }) => React.createElement(
  'main',
  { className: 'module-placeholder' },
  React.createElement(
    'section',
    null,
    React.createElement('h1', null, title),
    React.createElement('p', null, 'This module is not available yet.')
  )
)

export default ModulePlaceholder
