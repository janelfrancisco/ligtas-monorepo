import React from 'react'
import '../Components/ModulePlaceholder.css'
import { getModulePlaceholderMessage } from '../Functions/ModulePlaceholder.js'

const ModulePlaceholder = ({ title }) => React.createElement(
  'main',
  { className: 'module-placeholder' },
  React.createElement(
    'section',
    null,
    React.createElement('h1', null, title),
    React.createElement('p', null, getModulePlaceholderMessage())
  )
)

export default ModulePlaceholder
