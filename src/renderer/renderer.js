const React = require('react');
const ReactDOM = require('react-dom');
const GraphQLExplorer = require('../components/GraphQLExplorer');

// Import CSS
require('../styles/styles.css');

// Render the GraphQLExplorer component
ReactDOM.render(
  React.createElement(GraphQLExplorer, {
    defaultActiveTab: 'explorer' // Start with the explorer tab open
  }),
  document.getElementById('root')
);