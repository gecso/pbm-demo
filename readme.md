# About

Демо инкрементального бекапа через percona backaup mongo

## Подготовка

1. Клонируем demo репозиторий

```bash
git clone https://github.com/gecso/pbm-demo.git
```

2. Запускаем docker-compose

```bash
docker compose up -d
```

3. Проверяем статус запущенных контейнеров

```bash
docker compose ps
```

Должны увидеть 4 ноды mongo
NAME                       IMAGE         COMMAND                  SERVICE                    CREATED          STATUS          PORTS
mongo-pbm-4-primary        mongo:7.0.5   "docker-entrypoint.s…"   mongo-pbm-4-primary        34 seconds ago   Up 34 seconds   0.0.0.0:27017->27017/tcp, [::]:27017->27017/tcp
mongo-pbm-4-secondary-1    mongo:7.0.5   "docker-entrypoint.s…"   mongo-pbm-4-secondary-1    34 seconds ago   Up 34 seconds   0.0.0.0:27018->27017/tcp, [::]:27018->27017/tcp
mongo-pbm-4-secondary-2    mongo:7.0.5   "docker-entrypoint.s…"   mongo-pbm-4-secondary-2    34 seconds ago   Up 34 seconds   0.0.0.0:27019->27017/tcp, [::]:27019->27017/tcp
mongo-pbm-4-secondary-ro   mongo:7.0.5   "docker-entrypoint.s…"   mongo-pbm-4-secondary-ro   34 seconds ago   Up 34 seconds   0.0.0.0:27020->27017/tcp, [::]:27020->27017/tcp
pbm-minio                  minio/minio   "/usr/bin/docker-ent…"   minio                      34 seconds ago   Up 33 seconds   0.0.0.0:9000-9001->9000-9001/tcp, [::]:9000-9001->9000-9001/tcp

4. Настройка ReplicaSet для mongo

```bash
docker exec -i mongo-pbm-4-primary mongosh -u admin -p admin --authenticationDatabase admin < ./setup-replica
```

5. Проверяем статус ReplicaSet

```bash
docker exec -i mongo-pbm-4-primary mongosh -u admin -p admin --authenticationDatabase admin --eval "rs.status()"
```

6. Конфигурируем Percona Backup For MongoDb

```bash
docker exec -i pbm-primary pbm config --file - < pbm-storage.yaml
```

7. Проверяем конфигурацию
```bash
docker exec -it pbm-primary pbm config
```

8. Добавить в /etc/hosts

```bash
echo -e "\n# mongo backup demo\n127.0.0.1 mongo-pbm-4-primary\n127.0.0.1 mongo-pbm-4-secondary-1\n127.0.0.1 mongo-pbm-4-secondary-2\n127.0.0.1 mongo-pbm-4-secondary-ro" | sudo tee -a /etc/hosts > /dev/null
```

9. Запускаем генерацию данных

```bash
npm install && npm run start
```

## Тестирую backup

1. Заходи в котейнер pbm-primary

```bash
docker exec -it pbm-primary bash -c "pbm status"
```

В результате команды видим ошибку
! ERROR while running PITR backup: 2026-03-13T12:54:59.000+0000 E [mongo-pbm-4/mongo-pbm-4-secondary-ro:27017] [pitr] init: catchup: get last backup: no backup found. full backup is required to start PITR

Это нормально, тк у нас нет начального backup-а

2. Делаем полный backup 

```bash
docker exec -it pbm-primary bash -c "pbm backup"
```

3. Проверяем наличие backup-ов

```bash
docker exec -it pbm-primary bash -c "pbm list"
```

Видим

Backups:
========
S3 us-east-1 http://pbm-minio:9000/pbm-backups/mongo-pbm-4
  Snapshots:
    2026-03-13T12:56:23Z 1004.32KB <logical> success [restore_to_time: 2026-03-13T12:56:27]

   > 2026-03-13T12:56:23Z - имя бэкапа


## Проверка кол-ва документов в БД

```bash
mongosh "mongodb://admin:admin@localhost:27017" --eval "db.getSiblingDB('testdb1').people.find().count()"
```


## Тестовое восстановление данных

Восстанавливать бэкап рекомендуется на отдельный replica set [Документация pbm](https://docs.percona.com/percona-backup-mongodb/features/restore-new-env.html), но в качестве примера выполним в том же, где и делали бэкап. 
!!! Перед выполнением восстановления рекоментдуется отключить Point-in-time-recovery (PITR),выполнив команду:

```bash
docker exec -it pbm-primary bash -c "pbm config --set pitr.enabled=false"
```

Выполнение восстановления:

```bash
docker exec -it pbm-primary bash -c "pbm restore --base-snapshot 2026-03-13T12:56:23Z --time 2026-03-13T13:10:14"
```

Параметр *--base-snapshot* необязателен (использовать когда есть несколько бэкапов и необходимо выбрать специфический). В качестве значения используем название, которое видим в списке снепшотов(2026-03-13T12:56:23Z

S3 us-east-1:
  Snapshots:
    ## **2026-03-13T12:56:23Z** 1004.32KB <logical> success [restore_to_time: 2026-03-13T12:56:27]

Параметр *--time* - время, до которого хотив восстановить данные (должно быть в промежутке между временем бэкапа и временем последнего чвнка данных)


После восстановления для включения PITR выполнить команду:
```bash
docker exec -it pbm-primary bash -c "pbm config --set pitr.enabled=true"
```
