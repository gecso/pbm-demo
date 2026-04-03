
### 

docker compose up -d

### init first replicaset


docker exec -it mongo-pbm-4-primary mongosh -u admin -p admin --authenticationDatabase admin

rs.initiate({
  _id: "mongo-pbm-4",
  members: [
    { _id: 0, host: "mongo-pbm-4-primary:27017", priority: 2 },
    { _id: 1, host: "mongo-pbm-4-secondary-1:27017", priority: 1 },
    { _id: 2, host: "mongo-pbm-4-secondary-2:27017", priority: 1 },
    { _id: 3, host: "mongo-pbm-4-secondary-ro:27017", priority: 0, votes: 0, hidden: true }
  ]
})

### init second replicaset

docker exec -it mongo-pbm-2-primary mongosh -u admin -p admin --authenticationDatabase admin


rs.initiate({
  _id: "mongo-pbm-2",
  members: [
    { _id: 0, host: "mongo-pbm-2-primary:27017", priority: 2 },
    { _id: 3, host: "mongo-pbm-2-secondary-1:27017", priority: 0, votes: 0, hidden: true }
  ]
})

### add hosts config

sudo nano /etc/hosts

127.0.0.1  mongo-pbm-4-primary
127.0.0.1  mongo-pbm-4-secondary-1
127.0.0.1  mongo-pbm-4-secondary-2
127.0.0.1  mongo-pbm-4-secondary-ro

127.0.0.1  mongo-pbm-2-primary
127.0.0.1  mongo-pbm-2-secondary-1

### add connnection to the mongo rs-1  to the compass

mongodb://admin:admin@127.0.0.1:27017/?replicaSet=mongo-pbm-4&authSource=admin

### Fill mongo first replica set with data 

### add bucket pbm-backups in Minio

### настраиваем сторедж настройки для pbm 

docker exec -i pbm-primary pbm config --file - < pbm-storage.yaml

docker exec -i pbm2-primary pbm config --file - < pbm-storage2.yaml

### делаем бэкап на 1м репдликасете 

pbm backup


### восстанавливаем данные на втором репликасете

pbm config --force-resync

pbm restore 2026-03-27T14:11:08Z --replset-remapping="mongo-pbm-2=mongo-pbm-4"

### проверяем данные на втором репликасете

mongosh

use admin

db.auth("admin", "admin")

db.adminCommand({ listDatabases: 1 })

### видим необходимые базы в списке

use testdb2

show collections
p
testdb2> db.people.find().limit(5).pretty()


[
  {
    _id: ObjectId('69c6865096877126bf24dd20'),
    name: 'User_1774618192174_18',
    age: 55,
    createdAt: ISODate('2026-03-27T13:29:52.174Z')
  },
  {
    _id: ObjectId('69c6865096877126bf24dd11'),
    name: 'User_1774618192174_3',
    age: 76,
    createdAt: ISODate('2026-03-27T13:29:52.174Z')
  },
  {
    _id: ObjectId('69c6865096877126bf24dd3b'),
    name: 'User_1774618192174_45',
    age: 30,
    createdAt: ISODate('2026-03-27T13:29:52.174Z')
  },
  {
    _id: ObjectId('69c6865096877126bf24dd45'),
    name: 'User_1774618192174_55',
    age: 54,
    createdAt: ISODate('2026-03-27T13:29:52.174Z')
  },
  {
    _id: ObjectId('69c6865096877126bf24dd49'),
    name: 'User_1774618192174_59',
    age: 75,
    createdAt: ISODate('2026-03-27T13:29:52.174Z')
  }
]




















==========
Восстановление в новый кластер




pbm restore 2026-03-27T13:33:08Z --replset-remapping="mongo-pbm-2=mongo-pbm-4"