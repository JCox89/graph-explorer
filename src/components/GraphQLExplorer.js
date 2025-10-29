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
      queryError: null,
      // New state for Postman-like features
      collections: [],
      selectedCollection: null,
      savedQueries: [],
      selectedQuery: null,
      headers: [{ key: 'Content-Type', value: 'application/json' }]
    };
  }

  async fetchSchema() {
    this.setState({ loading: true, error: null });

    try {
      // Prepare headers
      const headers = {
        'Content-Type': 'application/json'
      };
      
      // Add custom headers
      this.state.headers.forEach(header => {
        if (header.key && header.value) {
          headers[header.key] = header.value;
        }
      });

      const response = await fetch(this.state.url, {
        method: 'POST',
        headers,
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

  // Handle header change
  handleHeaderChange = (index, field, value) => {
    const headers = [...this.state.headers];
    headers[index] = { ...headers[index], [field]: value };
    this.setState({ headers });
  }

  // Add new header
  addHeader = () => {
    const headers = [...this.state.headers, { key: '', value: '' }];
    this.setState({ headers });
  }

  // Remove header
  removeHeader = (index) => {
    const headers = [...this.state.headers];
    headers.splice(index, 1);
    this.setState({ headers });
  }

  // Save current query
  saveQuery = () => {
    const { url, query, variables, headers } = this.state;
    const name = prompt('Enter a name for this query:');
    if (name) {
      const savedQueries = [...this.state.savedQueries, {
        name,
        url,
        query,
        variables,
        headers: [...headers]
      }];
      this.setState({ savedQueries });
      
      // Save to localStorage for persistence
      localStorage.setItem('savedQueries', JSON.stringify(savedQueries));
    }
  }

  // Load saved query
  loadQuery = (index) => {
    const query = this.state.savedQueries[index];
    if (query) {
      this.setState({
        selectedQuery: index,
        url: query.url,
        query: query.query,
        variables: query.variables,
        headers: [...query.headers]
      });
    }
  }

  // Execute GraphQL query
  async executeQuery() {
    if (!this.state.url) {
      this.setState({ queryError: 'Please enter a GraphQL endpoint URL' });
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

      // Prepare headers
      const headers = {
        'Content-Type': 'application/json'
      };
      
      // Add custom headers
      this.state.headers.forEach(header => {
        if (header.key && header.value) {
          headers[header.key] = header.value;
        }
      });

      // Execute the query against the endpoint
      const response = await fetch(this.state.url, {
        method: 'POST',
        headers,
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

  // Load saved queries from localStorage on component mount
  componentDidMount() {
    try {
      const savedQueries = localStorage.getItem('savedQueries');
      if (savedQueries) {
        this.setState({ savedQueries: JSON.parse(savedQueries) });
      }
    } catch (error) {
      console.error('Error loading saved queries:', error);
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
    const { query, variables, results, queryLoading, queryError, headers, savedQueries, selectedQuery } = this.state;

    return React.createElement(
      'div',
      { className: 'explorer-tab' },
      
      // Saved Queries Sidebar
      React.createElement(
        'div',
        { className: 'saved-queries-sidebar' },
        React.createElement('h3', null, 'Saved Queries'),
        React.createElement(
          'button',
          {
            className: 'save-button',
            onClick: this.saveQuery
          },
          'Save Current Query'
        ),
        React.createElement(
          'ul',
          { className: 'saved-queries-list' },
          savedQueries.map((savedQuery, index) => 
            React.createElement(
              'li',
              { 
                key: index,
                className: selectedQuery === index ? 'selected' : '',
                onClick: () => this.loadQuery(index)
              },
              savedQuery.name
            )
          )
        )
      ),
      
      // Main Content
      React.createElement(
        'div',
        { className: 'explorer-main' },
        
        // Headers Section
        React.createElement(
          'div',
          { className: 'headers-section' },
          React.createElement('h4', null, 'Headers'),
          React.createElement(
            'div',
            { className: 'headers-list' },
            headers.map((header, index) => 
              React.createElement(
                'div',
                { key: index, className: 'header-item' },
                React.createElement(
                  'input',
                  {
                    type: 'text',
                    placeholder: 'Header name',
                    value: header.key,
                    onChange: (e) => this.handleHeaderChange(index, 'key', e.target.value),
                    className: 'header-key'
                  }
                ),
                React.createElement(
                  'input',
                  {
                    type: 'text',
                    placeholder: 'Value',
                    value: header.value,
                    onChange: (e) => this.handleHeaderChange(index, 'value', e.target.value),
                    className: 'header-value'
                  }
                ),
                React.createElement(
                  'button',
                  {
                    onClick: () => this.removeHeader(index),
                    className: 'remove-header-button'
                  },
                  'Remove'
                )
              )
            ),
            React.createElement(
              'button',
              {
                onClick: this.addHeader,
                className: 'add-header-button'
              },
              'Add Header'
            )
          )
        ),
        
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