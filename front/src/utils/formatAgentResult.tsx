export const formatAgentResult = (text: string, colorScheme: 'blue' | 'gray' = 'gray') => {
  // Split text into lines and process each line
  const lines = text.split('\n')
  
  // Define color classes based on scheme
  const colors = {
    blue: {
      header: 'text-blue-800',
      text: 'text-blue-700',
      codeBg: 'bg-blue-100',
      codeText: 'text-blue-800'
    },
    gray: {
      header: 'text-gray-900',
      text: 'text-gray-700',
      codeBg: 'bg-gray-100',
      codeText: 'text-gray-800'
    }
  }
  
  const currentColors = colors[colorScheme]
  
  return lines.map((line, index) => {
    // Handle headers (####, ###, ##, #)
    if (line.startsWith('#### ')) {
      return (
        <h4 key={index} className={`text-base font-semibold ${currentColors.header} mt-3 mb-2 first:mt-0`}>
          {line.replace('#### ', '')}
        </h4>
      )
    }
    if (line.startsWith('### ')) {
      return (
        <h3 key={index} className={`text-lg font-semibold ${currentColors.header} mt-4 mb-2 first:mt-0`}>
          {line.replace('### ', '')}
        </h3>
      )
    }
    if (line.startsWith('## ')) {
      return (
        <h2 key={index} className={`text-xl font-bold ${currentColors.header} mt-6 mb-3 first:mt-0`}>
          {line.replace('## ', '')}
        </h2>
      )
    }
    if (line.startsWith('# ')) {
      return (
        <h1 key={index} className={`text-2xl font-bold ${currentColors.header} mt-6 mb-4 first:mt-0`}>
          {line.replace('# ', '')}
        </h1>
      )
    }
    
    // Handle bold text (**text**)
    if (line.includes('**')) {
      const parts = line.split(/(\*\*.*?\*\*)/g)
      return (
        <p key={index} className="mb-2">
          {parts.map((part, partIndex) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return (
                <strong key={partIndex} className={`font-semibold ${currentColors.header}`}>
                  {part.slice(2, -2)}
                </strong>
              )
            }
            return part
          })}
        </p>
      )
    }
    
    // Handle numbered lists
    if (/^\d+\.\s/.test(line)) {
      return (
        <div key={index} className="ml-4 mb-1">
          <span className={`font-medium ${currentColors.text}`}>{line}</span>
        </div>
      )
    }
    
    // Handle bullet points
    if (line.startsWith('- ')) {
      return (
        <div key={index} className="ml-4 mb-1">
          <span className={currentColors.text}>• {line.slice(2)}</span>
        </div>
      )
    }
    
    // Handle code blocks (backticks)
    if (line.includes('`')) {
      const parts = line.split(/(`.*?`)/g)
      return (
        <p key={index} className="mb-2">
          {parts.map((part, partIndex) => {
            if (part.startsWith('`') && part.endsWith('`')) {
              return (
                <code key={partIndex} className={`${currentColors.codeBg} px-1 py-0.5 rounded text-xs font-mono ${currentColors.codeText}`}>
                  {part.slice(1, -1)}
                </code>
              )
            }
            return part
          })}
        </p>
      )
    }
    
    // Handle empty lines
    if (line.trim() === '') {
      return <div key={index} className="h-2"></div>
    }
    
    // Regular paragraphs
    return (
      <p key={index} className={`mb-2 ${currentColors.text}`}>
        {line}
      </p>
    )
  })
}
