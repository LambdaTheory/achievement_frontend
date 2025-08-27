# Docker 部署指南

本项目支持通过 Docker 进行部署，使用 nginx 作为 Web 服务器。

## 部署架构

- **构建阶段**: 使用 Node.js v22.0.0 和 pnpm 构建前端项目
- **运行阶段**: 使用 nginx:alpine 镜像提供静态文件服务
- **端口**: 8848

## 快速开始

### 1. 构建并启动服务

```bash
# 构建并启动容器
docker-compose up --build

# 后台运行
docker-compose up --build -d
```

### 2. 访问应用

应用将在以下地址可用：
- http://localhost:8848

### 3. 停止服务

```bash
# 停止容器
docker-compose down

# 停止并删除卷
docker-compose down -v
```

## 文件说明

- `docker-compose.yml`: Docker Compose 配置文件
- `Dockerfile`: 多阶段构建配置
- `nginx.conf`: Nginx 服务器配置
- `.dockerignore`: Docker 构建忽略文件

## 自定义配置

### 修改端口

在 `docker-compose.yml` 中修改端口映射：

```yaml
ports:
  - "你的端口:80"
```

### 修改 Nginx 配置

编辑 `nginx.conf` 文件来自定义 Nginx 行为。

## 生产环境注意事项

1. 确保设置适当的环境变量
2. 考虑使用 HTTPS
3. 配置适当的日志记录
4. 设置健康检查

## 健康检查

容器提供健康检查端点：
- GET http://localhost:8848/health

## 故障排除

### 查看日志

```bash
# 查看容器日志
docker-compose logs frontend

# 实时查看日志
docker-compose logs -f frontend
```

### 进入容器

```bash
# 进入运行中的容器
docker-compose exec frontend sh
```