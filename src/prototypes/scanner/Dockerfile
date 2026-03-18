FROM pytorch/pytorch:2.5.1-cuda12.1-cudnn9-runtime

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

RUN apt-get update && apt-get install -y \
    git \
    ffmpeg \
    libgl1 \
    libglib2.0-0 \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Create Python 3.10 env
RUN conda update -n base -c defaults conda -y && \
    conda create -y -n py310 python=3.10 && \
    conda clean -a -y
ENV PATH=/opt/conda/envs/py310/bin:$PATH

COPY requirements.docker.gpu.txt /app/requirements.docker.gpu.txt
COPY requirements-romp.txt /app/requirements-romp.txt

RUN python -V
RUN pip install -U pip setuptools wheel

# simple-romp build needs Cython available before it builds
RUN pip install "Cython==3.2.4"

# Make builds see Cython
ENV PIP_NO_BUILD_ISOLATION=1

# Cacheable layer
RUN pip install -r /app/requirements.docker.gpu.txt

# Cache bust only for ROMP
ARG ROMP_CACHE_BUST=1
RUN echo "romp cache bust: ${ROMP_CACHE_BUST}"

# Reinstall ROMP fresh whenever ROMP_CACHE_BUST changes
RUN PIP_NO_CACHE_DIR=1 pip install --no-build-isolation -r /app/requirements-romp.txt

# Sanity check
RUN python -c "import romp; print('romp import ok')"

COPY . /app

ENV PYTHONPATH=/app

# Default to HTTP server mode; use src.main for standalone CLI mode
EXPOSE 8000
CMD ["python", "-m", "src.server"]

