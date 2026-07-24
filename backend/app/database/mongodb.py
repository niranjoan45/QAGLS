import logging
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.config.config import settings

logger = logging.getLogger("qagls.database")
logging.basicConfig(level=logging.INFO)

class MockCursor:
    def __init__(self, data):
        self.data = data
        self.index = 0
        
    def limit(self, num):
        self.data = self.data[:num]
        return self
        
    def sort(self, *args, **kwargs):
        # Simplistic mock sorting - can be expanded if needed
        return self
        
    def __aiter__(self):
        return self
        
    async def __anext__(self):
        if self.index < len(self.data):
            val = self.data[self.index]
            self.index += 1
            return val
        raise StopAsyncIteration
        
    async def to_list(self, length=None):
        if length is not None:
            return self.data[:length]
        return self.data

class MockCollection:
    def __init__(self, name):
        self.name = name
        self.store = {}  # In-memory dictionary storing documents by _id or id
        
    async def insert_one(self, document):
        if "_id" not in document and "id" in document:
            document["_id"] = document["id"]
        elif "_id" not in document:
            document["_id"] = str(len(self.store) + 1)
        self.store[document["_id"]] = document
        class InsertResult:
            inserted_id = document["_id"]
        return InsertResult()
        
    async def insert_many(self, documents):
        for doc in documents:
            await self.insert_one(doc)
        return True

    async def find_one(self, filter_query):
        for doc in self.store.values():
            if self._matches(doc, filter_query):
                return doc
        return None

    def find(self, filter_query=None):
        if not filter_query:
            return MockCursor(list(self.store.values()))
        results = []
        for doc in self.store.values():
            if self._matches(doc, filter_query):
                results.append(doc)
        return MockCursor(results)

    def _matches(self, doc, filter_query):
        for k, v in filter_query.items():
            if k == "$or":
                if not any(self._matches(doc, clause) for clause in v):
                    return False
            elif isinstance(v, dict):
                doc_val = doc.get(k)
                for op, operand in v.items():
                    if op == "$ne" and doc_val == operand:
                        return False
                    elif op == "$in" and doc_val not in operand:
                        return False
                    elif op == "$nin" and doc_val in operand:
                        return False
                    elif op == "$gt" and not (doc_val is not None and doc_val > operand):
                        return False
                    elif op == "$lt" and not (doc_val is not None and doc_val < operand):
                        return False
            else:
                if doc.get(k) != v:
                    return False
        return True

    async def update_one(self, filter_query, update_query, upsert=False):
        doc = await self.find_one(filter_query)
        if not doc:
            if upsert:
                # Basic upsert
                new_doc = filter_query.copy()
                if "$set" in update_query:
                    new_doc.update(update_query["$set"])
                await self.insert_one(new_doc)
                return True
            return False
            
        if "$set" in update_query:
            doc.update(update_query["$set"])
        return True

    async def update_many(self, filter_query, update_query):
        for doc in self.store.values():
            if self._matches(doc, filter_query):
                if "$set" in update_query:
                    doc.update(update_query["$set"])
        return True

    async def delete_one(self, filter_query):
        doc = await self.find_one(filter_query)
        if doc:
            self.store.pop(doc["_id"])
            return True
        return False

    async def delete_many(self, filter_query):
        to_del = []
        for doc in self.store.values():
            match = True
            for k, v in filter_query.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                to_del.append(doc["_id"])
        for k in to_del:
            self.store.pop(k)
        return True

    async def count_documents(self, filter_query):
        return sum(1 for doc in self.store.values() if self._matches(doc, filter_query))

class MockDatabase:
    def __init__(self):
        self.collections = {}
        
    def __getitem__(self, name):
        if name not in self.collections:
            self.collections[name] = MockCollection(name)
        return self.collections[name]

class DatabaseManager:
    def __init__(self):
        self.client = None
        self.db = None
        self.is_mock = False

    async def connect(self):
        try:
            logger.info(f"Connecting to MongoDB at {settings.MONGODB_URL}...")
            # Set a 10 second timeout for cloud Atlas connections
            self.client = AsyncIOMotorClient(settings.MONGODB_URL, serverSelectionTimeoutMS=10000)
            # Try to ping the server
            await self.client.admin.command('ping')
            self.db = self.client[settings.DATABASE_NAME]
            self.is_mock = False
            logger.info("Successfully connected to MongoDB!")
        except Exception as e:
            logger.warning(f"Failed to connect to MongoDB ({e}). Falling back to In-Memory Mock Database.")
            self.db = MockDatabase()
            self.is_mock = True

    async def disconnect(self):
        if self.client and not self.is_mock:
            self.client.close()
            logger.info("Disconnected MongoDB client.")

db_manager = DatabaseManager()

def get_db():
    return db_manager.db
