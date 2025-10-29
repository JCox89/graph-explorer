const React = require('react');
const { buildClientSchema, printSchema, getIntrospectionQuery } = require('graphql');

class GraphQLExplorer extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      url: '',
      schema: null,
      sdlView: '',
      loading: false,
      error: null,
      activeTab: props.defaultActiveTab || 'schema', // 'schema', 'docs', 'explorer'
      query: '# Enter your GraphQL query here\n\nquery {\n  \n}',
      variables: '{\n  \n}',
      results: '',
      queryLoading: false,
      queryError: null
    };
  }

  async fetchSchema() {
    this.setState({ loading: true, error: null });

    try {
      const response = await fetch(this.state.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: getIntrospectionQuery() })
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch schema: ${response.statusText}`);
      }

      const introspectionResult = await response.json();

      if (introspectionResult.errors) {
        throw new Error(`Error fetching schema: ${introspectionResult.errors[0].message}`);
      }

      // Build a client schema from introspection results
      const schema = buildClientSchema(introspectionResult.data);

      // Convert schema to SDL format
      const sdl = printSchema(schema);

      this.setState({
        schema,
        sdlView: sdl,
        loading: false
      });
    } catch (error) {
      this.setState({
        error: error.message,
        loading: false
      });
    }
  }

  handleUrlChange = (e) => {
    this.setState({ url: e.target.value });
  }

  handleTabChange = (tab) => {
    this.setState({ activeTab: tab });
  }

  // Handle query change
  handleQueryChange = (e) => {
    this.setState({ query: e.target.value });
  }

  // Handle variables change
  handleVariablesChange = (e) => {
    this.setState({ variables: e.target.value });
  }

  // Execute GraphQL query
  async executeQuery() {
    if (!this.state.schema || !this.state.url) {
      return;
    }

    this.setState({ queryLoading: true, queryError: null });

    try {
      // Parse variables
      let variables = {};
      try {
        variables = this.state.variables.trim() ? JSON.parse(this.state.variables) : {};
      } catch (e) {
        throw new Error(`Variables are invalid JSON: ${e.message}`);
      }

      // Execute the query against the endpoint
      const response = await fetch(this.state.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: this.state.query,
          variables: variables
        })
      });

      if (!response.ok) {
        throw new Error(`Request failed: ${response.statusText}`);
      }

      const result = await response.json();
      this.setState({
        results: JSON.stringify(result, null, 2),
        queryLoading: false
      });
    } catch (error) {
      this.setState({
        queryError: error.message,
        queryLoading: false
      });
    }
  }

  renderSchemaTab() {
    return React.createElement(
      'div',
      { className: 'schema-tab' },
      React.createElement('h3', null, 'GraphQL Schema (SDL)'),
      React.createElement(
        'pre',
        { className: 'sdl-viewer' },
        this.state.sdlView || 'No schema loaded. Enter a GraphQL endpoint URL and click "Fetch Schema".'
      )
    );
  }

  renderDocsTab() {
    if (!this.state.schema) {
      return React.createElement('div', null, 'No schema loaded. Please fetch a schema first.');
    }

    // Here we would render documentation based on the schema
    // This is a simplified version
    return React.createElement(
      'div',
      { className: 'docs-tab' },
      React.createElement('h3', null, 'Schema Documentation'),
      React.createElement(
        'div',
        { className: 'schema-types' },
        React.createElement('h4', null, 'Types'),
        React.createElement(
          'ul',
          null,
          Object.values(this.state.schema.getTypeMap())
            .filter(type => !type.name.startsWith('__'))
            .map(type => 
              React.createElement(
                'li',
                { key: type.name },
                React.createElement('strong', null, type.name),
                ': ',
                type.description
              )
            )
        )
      )
    );
  }

  renderExplorerTab() {
    if (!this.state.schema) {
      return React.createElement('div', null, 'No schema loaded. Please fetch a schema first.');
    }

    const { query, variables, results, queryLoading, queryError } = this.state;

    return React.createElement(
      'div',
      { className: 'explorer-tab' },
      React.createElement('h3', null, 'GraphQL Query Builder'),

      // Query editor and results container
      React.createElement(
        'div',
        { className: 'query-container' },

        // Left panel - Query editor
        React.createElement(
          'div',
          { className: 'query-editor-panel' },
          React.createElement(
            'div',
            { className: 'panel-header' },
            React.createElement('h4', null, 'Query')
          ),
          React.createElement(
            'textarea',
            {
              className: 'query-editor',
              value: query,
              onChange: this.handleQueryChange,
              spellCheck: false
            }
          ),

          // Variables editor
          React.createElement(
            'div',
            { className: 'panel-header variables-header' },
            React.createElement('h4', null, 'Variables')
          ),
          React.createElement(
            'textarea',
            {
              className: 'variables-editor',
              value: variables,
              onChange: this.handleVariablesChange,
              spellCheck: false
            }
          ),

          // Execute button
          React.createElement(
            'button',
            {
              className: 'execute-button',
              onClick: () => this.executeQuery(),
              disabled: queryLoading
            },
            queryLoading ? 'Executing...' : 'Execute Query'
          )
        ),

        // Right panel - Results viewer
        React.createElement(
          'div',
          { className: 'results-panel' },
          React.createElement(
            'div',
            { className: 'panel-header' },
            React.createElement('h4', null, 'Results')
          ),
          queryError && React.createElement(
            'div',
            { className: 'query-error' },
            'Error: ',
            queryError
          ),
          React.createElement(
            'pre',
            { className: 'results-viewer' },
            results || 'Execute a query to see results'
          )
        )
      )
    );
  }

  render() {
    const { loading, error, activeTab } = this.state;

    return React.createElement(
      'div',
      { className: 'graphql-explorer' },
      React.createElement(
        'div',
        { className: 'url-input-container' },
        React.createElement('input', {
          type: 'text',
          value: this.state.url,
          onChange: this.handleUrlChange,
          placeholder: 'Enter GraphQL endpoint URL',
          className: 'url-input'
        }),
        React.createElement(
          'button',
          {
            onClick: () => this.fetchSchema(),
            disabled: loading || !this.state.url,
            className: 'fetch-button'
          },
          loading ? 'Loading...' : 'Fetch Schema'
        )
      ),
      error && React.createElement(
        'div',
        { className: 'error-message' },
        'Error: ',
        error
      ),
      React.createElement(
        'div',
        { className: 'tabs' },
        React.createElement(
          'button',
          {
            className: activeTab === 'schema' ? 'active' : '',
            onClick: () => this.handleTabChange('schema')
          },
          'Schema'
        ),
        React.createElement(
          'button',
          {
            className: activeTab === 'docs' ? 'active' : '',
            onClick: () => this.handleTabChange('docs')
          },
          'Docs'
        ),
        React.createElement(
          'button',
          {
            className: activeTab === 'explorer' ? 'active' : '',
            onClick: () => this.handleTabChange('explorer')
          },
          'Explorer'
        )
      ),
      React.createElement(
        'div',
        { className: 'tab-content' },
        activeTab === 'schema' && this.renderSchemaTab(),
        activeTab === 'docs' && this.renderDocsTab(),
        activeTab === 'explorer' && this.renderExplorerTab()
      )
    );
  }
}

module.exports = GraphQLExplorer;
