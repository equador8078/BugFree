# 🚀 ChromaDB & Semantic Embeddings Setup

This document explains how to set up ChromaDB and OpenAI embeddings for the Bugfree codebase analysis system.

## 📋 Prerequisites

1. **Python 3.8+** (for ChromaDB)
2. **Node.js 20+** (for the application)
3. **OpenAI API Key** (for embeddings)

## 🔧 Installation

### 1. Install ChromaDB

```bash
# Install ChromaDB via pip
pip install chromadb

# Or use the setup script
npm run setup-chromadb
```

### 2. Set Environment Variables

Create a `.env.local` file in the project root:

```bash
# Required: OpenAI API Key
OPENAI_API_KEY=your_openai_api_key_here

# Optional: ChromaDB Configuration
CHROMA_HOST=localhost
CHROMA_PORT=8000
CHROMA_PERSIST_DIRECTORY=./.chroma

# Optional: Embedding Configuration
EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_DIMENSIONS=1536
EMBEDDING_BATCH_SIZE=100
```

### 3. Start ChromaDB Server

```bash
# Option 1: Use npm script
npm run chromadb

# Option 2: Direct command
chroma run --host localhost --port 8000
```

## 🏗️ Architecture

### Components

1. **ChromaDBService** (`src/lib/semantic/chromadb-service.ts`)
   - Manages ChromaDB client and collections
   - Stores and retrieves embeddings
   - Handles batch operations

2. **EmbeddingService** (`src/lib/semantic/embedding-service.ts`)
   - Generates OpenAI embeddings
   - Handles batch processing
   - Manages API rate limits

3. **Updated CodeIndexer** (`src/lib/semantic/code-indexer.ts`)
   - Generates real semantic embeddings
   - Stores embeddings in ChromaDB
   - Falls back to hash-based embeddings if OpenAI fails

4. **Enhanced ContextRetrieval** (`src/lib/semantic/context-retrieval.ts`)
   - Uses ChromaDB for semantic search
   - Falls back to local search if ChromaDB unavailable

### Data Flow

```
Code Files → Parse AST → Extract Symbols → Generate Embeddings → Store in ChromaDB
                                                                    ↓
Query → ChromaDB Search → Vector Similarity → Ranked Results → Context Response
```

## 🚀 Usage

### Basic Usage

```typescript
import { indexCodebase, getChromaService } from '@/lib/semantic';

// Index codebase with real embeddings
const semanticIndex = await indexCodebase('./src');

// Search using ChromaDB
const chromaService = getChromaService();
const results = await chromaService.searchSimilar('API testing', 10);
```

### Advanced Usage

```typescript
import { getEmbeddingService, getChromaService } from '@/lib/semantic';

// Generate embeddings for custom text
const embeddingService = getEmbeddingService();
const embedding = await embeddingService.generateEmbedding('custom text');

// Search with filters
const chromaService = getChromaService();
const symbolResults = await chromaService.searchSymbols('function', 5);
const fileResults = await chromaService.searchFiles('component', 5);
```

## 🔍 Features

### Semantic Search
- **Vector Similarity**: Uses OpenAI embeddings for semantic understanding
- **Context-Aware**: Searches both symbols and files
- **Filtered Search**: Search by type (symbols, files, specific categories)
- **Relevance Scoring**: Results ranked by semantic similarity

### Persistence
- **Local Storage**: Embeddings stored in `.chroma` directory
- **Incremental Updates**: Only re-index changed files
- **Batch Processing**: Efficient handling of large codebases

### Fallback System
- **Graceful Degradation**: Falls back to hash-based embeddings if OpenAI fails
- **Local Search**: Falls back to local search if ChromaDB unavailable
- **Error Handling**: Comprehensive error handling and logging

## 🛠️ Configuration

### Embedding Models

| Model | Dimensions | Cost | Use Case |
|-------|------------|------|----------|
| `text-embedding-3-small` | 1536 | Low | General purpose (default) |
| `text-embedding-3-large` | 3072 | High | High accuracy needed |
| `text-embedding-ada-002` | 1536 | Medium | Legacy compatibility |

### ChromaDB Settings

```typescript
// Custom configuration
const config = {
  collectionName: 'my-codebase',
  persistDirectory: './custom-chroma',
  host: 'localhost',
  port: 8000
};
```

## 🐛 Troubleshooting

### Common Issues

1. **ChromaDB Connection Failed**
   ```bash
   # Check if ChromaDB is running
   curl http://localhost:8000/api/v1/heartbeat
   
   # Restart ChromaDB
   npm run chromadb
   ```

2. **OpenAI API Errors**
   ```bash
   # Check API key
   echo $OPENAI_API_KEY
   
   # Test API connection
   curl -H "Authorization: Bearer $OPENAI_API_KEY" \
        https://api.openai.com/v1/models
   ```

3. **Memory Issues**
   ```bash
   # Reduce batch size
   export EMBEDDING_BATCH_SIZE=50
   
   # Use smaller model
   export EMBEDDING_MODEL=text-embedding-3-small
   ```

### Performance Optimization

1. **Batch Size**: Adjust `EMBEDDING_BATCH_SIZE` based on available memory
2. **Model Selection**: Use `text-embedding-3-small` for cost efficiency
3. **Persistence**: Use local ChromaDB for faster startup
4. **Caching**: Embeddings are cached to avoid regeneration

## 📊 Monitoring

### Logs
- Embedding generation progress
- ChromaDB storage operations
- Search performance metrics
- Error handling and fallbacks

### Metrics
- Total embeddings generated
- Search response times
- ChromaDB storage usage
- API rate limit usage

## 🔄 Migration

### From Hash-based to Real Embeddings

1. Set up ChromaDB and OpenAI
2. Run the indexing process
3. The system automatically migrates to real embeddings
4. Old hash-based embeddings are replaced

### Backup and Restore

```bash
# Backup ChromaDB data
cp -r ./.chroma ./chroma-backup

# Restore from backup
cp -r ./chroma-backup ./.chroma
```

## 🚀 Next Steps

1. **Fine-tuning**: Customize embedding models for your codebase
2. **Advanced Search**: Implement complex query filters
3. **Real-time Updates**: Add file watching for live updates
4. **Analytics**: Add search analytics and insights
5. **Integration**: Connect with other development tools

## 📚 Resources

- [ChromaDB Documentation](https://docs.trychroma.com/)
- [OpenAI Embeddings Guide](https://platform.openai.com/docs/guides/embeddings)
- [Vector Database Comparison](https://www.pinecone.io/learn/vector-database/)
