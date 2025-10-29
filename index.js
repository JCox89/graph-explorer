const { getIntrospectionQuery } = require('graphql');
const React = require('react');
const ReactDOM = require('react-dom');
const GraphQLExplorer = require('./components/GraphQLExplorer');

// Main plugin module for template tags
module.exports.templateTags = [
  {
    name: 'graphqlExplorer',
    displayName: 'GraphQL Explorer',
    description: 'Explore GraphQL schemas and introspect using a URL',
    args: [
      {
        displayName: 'GraphQL Endpoint URL',
        type: 'string',
        placeholder: 'https://api.example.com/graphql'
      }
    ],
    async run(context, url) {
      try {
        if (!url) {
          return 'Please provide a GraphQL endpoint URL';
        }

        // Use node-fetch for server-side requests
        const fetch = require('node-fetch');

        // Fetch schema using introspection
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: getIntrospectionQuery() })
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch schema: ${response.statusText}`);
        }

        const introspectionResult = await response.json();

        if (introspectionResult.errors) {
          return `Error fetching schema: ${introspectionResult.errors[0].message}`;
        }

        // Return the schema in a formatted way
        return JSON.stringify(introspectionResult, null, 2);
      } catch (error) {
        return `Error: ${error.message}`;
      }
    }
  }
];

// Register the plugin UI components
module.exports.requestHooks = [
  context => {
    return {
      // This will be called when a request is being prepared
      requestHook(request) {
        return request;
      }
    };
  }
];

// Function to inject CSS into the document
function injectCSS(document) {
  const style = document.createElement('style');
  style.innerHTML = require('fs').readFileSync(`${__dirname}/components/styles.css`, 'utf8');

  // Add CSS to fix positioning of the graphql-explorer-container
  style.innerHTML += `
    #graphql-explorer-container {
      position: static !important;
      top: auto !important;
      left: auto !important;
      width: 100% !important;
      height: 100% !important;
    }

    /* Style for the header button */
    .header-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 2px;
      padding: 0.5rem 1rem;
      border-radius: 0.375rem;
      font-weight: 600;
      background-color: rgba(var(--color-surprise-rgb), var(--tw-bg-opacity));
      color: var(--color-font-surprise);
      border: 1px solid var(--hl-md);
      transition: all 0.2s;
    }

    .header-btn:hover {
      background-opacity: 0.8;
    }
  `;

  document.head.appendChild(style);
}

// Register UI components for the plugin
module.exports.requestGroupActions = [
  {
    label: 'GraphQL Explorer',
    action: async (context, models) => {
      // Create a dialog for the GraphQL Explorer
      const dialog = context.app.dialog('GraphQL Explorer', {
        tall: true,
        wide: true,
        onHide: () => {
          // Clean up when dialog is closed
          ReactDOM.unmountComponentAtNode(root);
        },
        render: (root) => {
          // Inject our CSS
          injectCSS(document);

          // Render our React component
          ReactDOM.render(
            React.createElement(GraphQLExplorer, {
              // Pass any props here if needed
              defaultActiveTab: 'explorer' // Start with the explorer tab open
            }),
            root
          );
        }
      });
    }
  }
];

// Add a workspace action for easy access
module.exports.workspaceActions = [
  {
    label: 'GraphQL',
    icon: 'fa-code-branch',
    className: 'header-btn', // Add a custom class for styling
    position: 'header', // Try to position it in the header
    action: async (context, models) => {
      // Create a dialog for the GraphQL Explorer
      // Make it large to feel more like a non-modal window
      const dialog = context.app.dialog('GraphQL Explorer', {
        tall: true,
        wide: true,
        onHide: () => {
          // Clean up when dialog is closed
          ReactDOM.unmountComponentAtNode(root);
        },
        render: (root) => {
          // Inject our CSS
          injectCSS(document);

          // Render our React component
          ReactDOM.render(
            React.createElement(GraphQLExplorer, {
              // Pass any props here if needed
              defaultActiveTab: 'explorer' // Start with the explorer tab open
            }),
            root
          );
        }
      });
    }
  }
];
