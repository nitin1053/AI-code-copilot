import React, { useState, useEffect } from 'react';

interface User {
  id: number;
  name: string;
  email: string;
}

interface Product {
  id: number;
  name: string;
  price: number;
  description: string;
}

// Accessibility Issues
const BadAccessibilityTS: React.FC = () => {
  return (
    <div>
      {/* Missing alt text */}
      <img src="/logo.png" />
      
      {/* Poor color contrast */}
      <button style={{ backgroundColor: '#ffff00', color: '#ffffff' }}>
        Low Contrast Button
      </button>
      
      {/* Missing ARIA labels */}
      <button onClick={() => alert('clicked')}>❌</button>
      
      {/* Input without label */}
      <input type="text" placeholder="Search..." />
      
      {/* Non-focusable interactive element */}
      <div onClick={() => console.log('clicked')} style={{ cursor: 'pointer' }}>
        Clickable div without keyboard access
      </div>
    </div>
  );
};

// Type Safety Issues  
const BadTypeSafety: React.FC = () => {
  const [user, setUser] = useState<any>(null); // Using 'any' type
  const [products] = useState<Product[]>([]);
  
  useEffect(() => {
    // Unsafe type assertion
    const userData = { id: 1, name: 'John' } as User;
    setUser(userData); // Missing email property
  }, []);

  const handleUserUpdate = (newUser: any) => { // Using 'any' parameter
    setUser(newUser);
  };

  return (
    <div>
      {/* Unsafe property access */}
      <h1>Welcome {user.name}</h1>
      <p>Email: {user.email.toLowerCase()}</p> {/* Potential runtime error */}
      
      {/* Missing null checks */}
      {products.map((product: Product) => (
        <div key={product.id}>
          <h3>{product.name}</h3>
          <p>{product.description.substring(0, 100)}</p> {/* Potential error if description is null */}
        </div>
      ))}
      
      <button onClick={() => handleUserUpdate({ name: 'Updated' })}>
        Update User
      </button>
    </div>
  );
};

// Performance Issues
const BadPerformanceTS: React.FC = () => {
  const [items, setItems] = useState<number[]>([]);
  const [filter, setFilter] = useState<string>('');

  // Expensive computation without memoization
  const expensiveFilter = (items: number[], filter: string): number[] => {
    console.log('Expensive filtering...'); // This will run on every render
    return items.filter(item => item.toString().includes(filter));
  };

  // Non-memoized callback
  const handleItemClick = (item: number) => {
    console.log('Clicked:', item);
  };

  useEffect(() => {
    // Potential memory leak - missing cleanup
    const interval = setInterval(() => {
      setItems(prev => [...prev, Math.random()]);
    }, 1000);
    
    // Missing return cleanup function
  }, []);

  return (
    <div>
      <input 
        type="text" 
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filter items"
      />
      
      {/* Re-computing expensive operation on every render */}
      {expensiveFilter(items, filter).map((item, index) => (
        // Missing key prop, using index
        <div key={index} onClick={() => handleItemClick(item)}>
          {item}
        </div>
      ))}
      
      {/* Large image without optimization */}
      <img 
        src="/ultra-high-res-image.jpg" 
        style={{ width: '100%', height: 'auto' }}
        alt="Large image"
      />
    </div>
  );
};

// Security Issues
const BadSecurityTS: React.FC = () => {
  const [userInput, setUserInput] = useState<string>('');
  const [htmlContent, setHtmlContent] = useState<string>('');

  // Unsafe eval usage
  const executeCode = (code: string): void => {
    eval(code); // Dangerous!
  };

  // XSS vulnerability
  const renderUserContent = (content: string): { __html: string } => {
    return { __html: content }; // No sanitization
  };

  return (
    <div>
      {/* XSS vulnerable */}
      <div dangerouslySetInnerHTML={renderUserContent(userInput)} />
      
      {/* Missing validation */}
      <input 
        type="text"
        value={userInput}
        onChange={(e) => setUserInput(e.target.value)}
        placeholder="Enter HTML content"
      />
      
      {/* Dangerous external link */}
      <a href={userInput} target="_blank">
        Visit User Link
      </a>
      
      {/* Unsafe code execution */}
      <button onClick={() => executeCode(userInput)}>
        Execute Code
      </button>
      
      {/* Local storage without encryption */}
      <button onClick={() => localStorage.setItem('userToken', 'sensitive-data')}>
        Store Sensitive Data
      </button>
    </div>
  );
};

// Design System Violations
interface ButtonProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  size?: 'small' | 'medium' | 'large';
}

const BadDesignSystem: React.FC = () => {
  return (
    <div>
      {/* Using inline styles instead of design tokens */}
      <button style={{ 
        backgroundColor: '#ff6b6b', 
        color: '#ffffff',
        padding: '12px 24px',
        borderRadius: '6px',
        fontSize: '14px'
      }}>
        Inline Styled Button
      </button>
      
      {/* Inconsistent spacing */}
      <div style={{ marginTop: '23px', marginLeft: '17px' }}>
        Non-standard spacing
      </div>
      
      {/* Custom color not from design tokens */}
      <div style={{ 
        backgroundColor: '#7c3aed', 
        color: '#f3f4f6',
        padding: '8px 16px'
      }}>
        Custom purple background
      </div>
      
      {/* Wrong typography */}
      <h1 style={{ 
        fontSize: '32px', 
        fontWeight: 600,
        lineHeight: '1.2',
        fontFamily: 'Comic Sans MS'
      }}>
        Wrong Typography
      </h1>
    </div>
  );
};

export { 
  BadAccessibilityTS, 
  BadTypeSafety, 
  BadPerformanceTS, 
  BadSecurityTS, 
  BadDesignSystem 
};