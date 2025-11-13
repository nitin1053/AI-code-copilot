import React from 'react';

// Accessibility Issues
const BadAccessibility = () => {
  return (
    <div>
      {/* Missing alt text */}
      <img src="/logo.png" />
      
      {/* Empty alt text */}
      <img src="/banner.jpg" alt="" />
      
      {/* Poor heading hierarchy */}
      <h1>Main Title</h1>
      <h1>Another Main Title</h1>
      <h3>Skipped H2</h3>
      
      {/* Missing form labels */}
      <form>
        <input type="text" placeholder="Enter email" />
        <input type="password" placeholder="Enter password" />
        <button type="submit">Login</button>
      </form>
    </div>
  );
};

// Security Issues
const BadSecurity = () => {
  const handleClick = () => {
    // Potentially unsafe eval
    eval('alert("This is dangerous!")');
  };

  return (
    <div>
      {/* Missing rel="noopener" */}
      <a href="https://external-site.com" target="_blank">
        External Link
      </a>
      
      {/* Inline event handlers */}
      <button onClick={() => eval('alert("XSS risk")')}>
        Dangerous Button
      </button>
      
      {/* innerHTML usage (potential XSS) */}
      <div dangerouslySetInnerHTML={{__html: '<script>alert("XSS")</script>'}} />
    </div>
  );
};

// Performance Issues
const BadPerformance = () => {
  // Large component re-renders
  const [count, setCount] = React.useState(0);
  
  // Expensive computation without memoization
  const expensiveValue = () => {
    let result = 0;
    for (let i = 0; i < 1000000; i++) {
      result += i;
    }
    return result;
  };

  return (
    <div>
      {/* Large images without lazy loading */}
      <img src="/large-image-4k.jpg" width="3840" height="2160" />
      
      {/* Missing key prop in list */}
      {[1, 2, 3, 4, 5].map(item => (
        <div>{item}</div>
      ))}
      
      {/* Expensive computation on every render */}
      <p>Expensive value: {expensiveValue()}</p>
      
      <button onClick={() => setCount(count + 1)}>
        Count: {count}
      </button>
    </div>
  );
};

// Structural Issues
const BadStructure = () => {
  return (
    <div>
      {/* Duplicate IDs */}
      <div id="content">First content</div>
      <div id="content">Duplicate ID content</div>
      
      {/* Invalid nesting */}
      <p>
        <div>Block element inside paragraph</div>
      </p>
      
      {/* Missing semantic elements */}
      <div className="header">
        <div className="nav">
          <div className="nav-item">Home</div>
          <div className="nav-item">About</div>
        </div>
      </div>
    </div>
  );
};

// SEO Issues
const BadSEO = () => {
  return (
    <div>
      {/* Missing or poor meta tags would be in the document head */}
      
      {/* Non-semantic markup */}
      <div className="main-content">
        <div className="article">
          <div className="title">Article Title</div>
          <div className="content">Article content here...</div>
        </div>
      </div>
      
      {/* Missing structured data */}
      <div className="product">
        <span className="price">$29.99</span>
        <span className="name">Product Name</span>
      </div>
    </div>
  );
};

// i18n Issues
const BadI18n = () => {
  return (
    <div>
      {/* Hardcoded text */}
      <h1>Welcome to Our Website</h1>
      <p>This is some hardcoded English text that should be translated.</p>
      
      {/* Hardcoded form placeholders */}
      <form>
        <input type="text" placeholder="Enter your name" />
        <input type="email" placeholder="Enter your email address" />
        <button type="submit">Submit Form</button>
      </form>
      
      {/* Hardcoded error messages */}
      <div className="error">
        Please fill in all required fields.
      </div>
      
      {/* Date formatting without locale consideration */}
      <p>Today's date: {new Date().toDateString()}</p>
    </div>
  );
};

export { BadAccessibility, BadSecurity, BadPerformance, BadStructure, BadSEO, BadI18n };