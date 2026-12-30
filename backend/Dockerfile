# Stage 1: Build with Maven & JDK 21
FROM maven:3.9.9-eclipse-temurin-21-alpine AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q package -DskipTests

# Stage 2: Minimal JRE 21 runtime image
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S jawais && adduser -S jawais -G jawais
USER jawais
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
