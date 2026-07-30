import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def test():
    try:
        c = AsyncIOMotorClient(
            'mongodb+srv://surendraniranjoan_db_user:sececse2024@qagls.4jchlgy.mongodb.net/?appName=QAGLS',
            serverSelectionTimeoutMS=15000
        )
        await c.admin.command('ping')
        print('SUCCESS: Connected to MongoDB Atlas!')
        dbs = await c.list_database_names()
        print('Databases:', dbs)
        c.close()
    except Exception as e:
        print(f'FAILED: {e}')

asyncio.run(test())
